import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { z } from '@oogabooga/core/zod'
import { type BrownFiChainId, PYTH_BASE_URL } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { BrownFiPoolCode } from '@oogabooga/graph/router'
import { BrownFiRPool } from '@oogabooga/graph/tines'
import { HermesClient } from '@pythnetwork/hermes-client'
import {
  type Address,
  decodeEventLog,
  getAddress,
  type Hex,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../Bex/types.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { MultiCallAggregator } from '../MulticallAggregator.js'
import { PermanentCache } from '../PermanentCache.js'
import type { PythPriceWatcher } from '../PythPriceWatcher/PythPriceWatcher.js'
import type { PriceResSchema } from '../PythPriceWatcher/pyth.schema.js'
import { TokenManager } from '../TokenManager.js'
import { UniV2EventsListenAbi } from '../UniV2Extractor/UniV2Events.js'
import {
  brownFiFactoryAbi,
  brownFiPairAbi,
  pythPriceFeedAbi,
} from './BrownFi.abi.js'
import { BrownFiEventsAbi, BrownFiPoolEventsAbi } from './BrownFiEvents.js'
import { PRICE_FEED_IDS } from './constants.js'
import type {
  BrownFiFactory,
  BrownFiPoolCacheRecord,
  BrownFiPoolState,
} from './types.js'

export class BrownFiExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager
  public readonly chainId: BrownFiChainId
  public seenBlocks: Set<number> = new Set()

  readonly factory: BrownFiFactory
  readonly pythConnection: HermesClient

  readonly poolState: AddressMap<BrownFiPoolState> = new AddressMap()
  readonly poolMap: AddressMap<BrownFiPoolCode> = new AddressMap()
  readonly priceFeedIds: Set<Hex> = new Set()

  readonly logFilter: LogFilter2
  readonly poolPermanentCache: PermanentCache<BrownFiPoolCacheRecord>

  private priceWatcher: PythPriceWatcher
  public watchedPools = 0
  public started = false
  public poolAddresses: Address[] = []
  readonly acceptableStaleness = 3_000 // 3 s

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('BrownFi')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: BrownFiFactory,
    cacheDir: string,
    logFilter: LogFilter2,
    priceWatcher: PythPriceWatcher,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `BrownFi-Tokens-${this.multiCallAggregator.chainId}`,
      )

    this.pythConnection = new HermesClient(PYTH_BASE_URL, {})
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `BrownFi-Pools-V3-${this.multiCallAggregator.chainId}`,
    )

    this.chainId = this.multiCallAggregator.chainId as BrownFiChainId
    this.factory = factory
    this.logFilter = logFilter
    this.priceWatcher = priceWatcher

    logFilter.addFilter(BrownFiEventsAbi, (logs?: Log[]) => {
      if (!logs) {
        logger.warning(
          'BrownFi Extractor: Log collecting failed. Pools refetching',
        )
        return this.fetchLatestPools()
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>

      for (const log of logs) {
        const eventType = this.processLog(log)
        eventTypeCount[eventType] += 1
      }

      const blockNumber = Number(logs[logs.length - 1].blockNumber) ?? undefined
      const { eventKnown, eventIgnore, eventUnknown, eventRemoved } =
        eventTypeCount

      const eventInfo = [
        eventKnown > 0 ? `${eventKnown} known` : '',
        eventIgnore > 0 ? `${eventIgnore} ignore` : '',
        eventUnknown > 0 ? `${eventUnknown} unknown` : '',
        eventRemoved > 0 ? `${eventRemoved} removed` : '',
      ]
        .filter((e) => e !== '')
        .join(', ')

      logger.info(
        `BrownFi Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private handlePriceUpdate = (priceRes: z.infer<typeof PriceResSchema>) => {
    if (this.poolState.size === 0) return

    for (const { id, price } of priceRes.parsed) {
      const feedId: Hex = `0x${id}`

      const asset = this.priceWatcher.poolToFeedIdMap.get(feedId)
      if (!asset) continue
      const newPrice = Number(price.price)

      for (const pc of this.poolState.values()) {
        pc.updateFeeData = [`0x${priceRes.binary.data[0]}`]
        if (feedId === pc.basePriceFeedId) {
          pc.baseOraclePrice = BigInt(newPrice)
        }

        if (feedId === pc.quotePriceFeedId) {
          pc.quoteOraclePrice = BigInt(newPrice)
        }
      }
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()
    this.priceWatcher.addCallback(this.handlePriceUpdate)

    logger.extractorInfo(
      `BrownFi Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('BrownFi Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    const poolTracker = this.poolState.get(log.address)
    if (!poolTracker) {
      this.addOrUpdatePool(log.address, undefined, undefined, true)
      return 'eventIgnore'
    }

    if (poolTracker && log.removed) {
      this.addOrUpdatePool(
        poolTracker.address,
        getAddress(poolTracker.token0.address),
        getAddress(poolTracker.token1.address),
      )
      return 'eventRemoved'
    }

    if (isAddressEqual(log.address, poolTracker.address)) {
      const { args, eventName } = decodeEventLog({
        abi: UniV2EventsListenAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'Sync': {
          poolTracker.reserve0 = args.reserve0
          poolTracker.reserve1 = args.reserve1
          this.poolState.set(poolTracker.address, poolTracker)
        }
      }
    }
    if (isAddressEqual(log.address, this.factory.address)) {
      const { args, eventName } = decodeEventLog({
        abi: BrownFiPoolEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'PairCreated': {
          this.addOrUpdatePool(args[2], args[0], args[1], true)
          return 'eventKnown'
        }
      }
    }
    return 'eventIgnore'
  }

  async addPoolsFromFactory() {
    let poolStates: BrownFiPoolCacheRecord[] = []
    const cachedRecords = await this.poolPermanentCache.getAllRecords()

    if (cachedRecords.length > 0) poolStates = cachedRecords
    else poolStates = await this.getAllPools()

    const promises = poolStates.map(async (r) => {
      const token0 = this.tokenManager.getKnownToken(r.token0)
      const token1 = this.tokenManager.getKnownToken(r.token1)

      if (!token0) {
        throw new Error(`BrownFi Extractor: unknown vault token ${r.address}`)
      }
      if (!token1) {
        throw new Error(`BrownFi Extractor: unknown asset token ${r.address}`)
      }

      try {
        const poolState = await this.fetchPoolState(r.address, token0, token1)
        const { baseFeedInfo, quoteFeedInfo } = this.getPoolPriceFeedInfo(
          poolState.basePriceFeedId,
          poolState.quotePriceFeedId,
        )
        this.priceWatcher.addFeedAssetPair(baseFeedInfo.asset, baseFeedInfo.id)
        this.priceWatcher.addFeedAssetPair(
          quoteFeedInfo.asset,
          quoteFeedInfo.id,
        )

        if (cachedRecords.length < 0) {
          this.poolPermanentCache.add({
            address: poolState.address,
            token0: poolState.token0.address as Address,
            token1: poolState.token1.address as Address,
            factory: this.factory.address,
            basePriceFeedId: poolState.basePriceFeedId,
            quotePriceFeedId: poolState.quotePriceFeedId,
          })
        }
        ++this.watchedPools
      } catch (e) {
        logger.extractorError(
          `BrownFi pool ${r.address} reading from cache failed`,
          e,
        )
        return
      }
    })
    await Promise.allSettled(promises)
  }

  async addOrUpdatePool(
    pool: Address,
    _token0?: Address,
    _token1?: Address,
    addToCache = false,
  ): Promise<void> {
    let token0: Token | undefined
    let token1: Token | undefined

    const factory = await this.multiCallAggregator.client.readContract({
      address: pool,
      abi: brownFiPairAbi,
      functionName: 'factory',
    })

    if (getAddress(factory) !== getAddress(this.factory.address)) {
      return
    }
    if (_token0 && _token1) {
      token0 = this.tokenManager.getKnownToken(_token0)
      token1 = this.tokenManager.getKnownToken(_token1)
    } else {
      const { token0: t0, token1: t1 } = await this.getPoolTokenPair(pool)
      token0 = this.tokenManager.getKnownToken(t0 as Address)
      token1 = this.tokenManager.getKnownToken(t1 as Address)
    }

    if (!token0 || !token1) {
      throw new Error(`Failed to initialize tokens for pool: ${pool}`)
    }

    try {
      const poolState = await this.fetchPoolState(pool, token0, token1)
      const { baseFeedInfo, quoteFeedInfo } = this.getPoolPriceFeedInfo(
        poolState.basePriceFeedId,
        poolState.quotePriceFeedId,
      )
      this.priceWatcher.addFeedAssetPair(baseFeedInfo.asset, baseFeedInfo.id)
      this.priceWatcher.addFeedAssetPair(quoteFeedInfo.asset, quoteFeedInfo.id)

      if (addToCache) {
        this.poolPermanentCache.add({
          address: poolState.address,
          token0: poolState.token0.address as Address,
          token1: poolState.token1.address as Address,
          factory: this.factory.address,
          basePriceFeedId: poolState.basePriceFeedId,
          quotePriceFeedId: poolState.quotePriceFeedId,
        })
      }
      ++this.watchedPools
    } catch (e) {
      logger.extractorError(`Ext2 pool ${pool} reading from cache failed`, e)
      return
    }
  }

  async fetchPoolState(poolAddress: Address, token0: Token, token1: Token) {
    const priceFeedContract =
      await this.multiCallAggregator.client.readContract({
        address: poolAddress,
        abi: brownFiPairAbi,
        functionName: 'priceFeed',
      })

    const functionNames = ['baseTokenPriceId', 'quoteTokenPriceId'] as const
    const [basePriceFeedId, quotePriceFeedId] =
      await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: functionNames.map((functionName) => ({
          address: priceFeedContract,
          abi: pythPriceFeedAbi,
          functionName,
        })),
      })

    const basePriceFeeds = Object.keys(PRICE_FEED_IDS[this.chainId])
    basePriceFeeds.forEach((f) => {
      this.priceFeedIds.add(f as Hex)
    })

    this.priceFeedIds.add(basePriceFeedId)
    this.priceFeedIds.add(quotePriceFeedId)

    const [reserves, kappa, fee, decimalShift, qti] =
      await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: poolAddress,
            abi: brownFiPairAbi,
            functionName: 'getReserves',
          },
          {
            address: poolAddress,
            abi: brownFiPairAbi,
            functionName: 'kappa',
          },
          {
            address: poolAddress,
            abi: brownFiPairAbi,
            functionName: 'fee',
          },
          {
            address: poolAddress,
            abi: brownFiPairAbi,
            functionName: 'decimalShift',
          },
          {
            address: poolAddress,
            abi: brownFiPairAbi,
            functionName: 'qti',
          },
        ],
      })

    const [t0, t1] = token0.sortsBefore(token1)
      ? [token0, token1]
      : [token1, token0]

    const priceFeedUpdateData = await this.pythConnection.getLatestPriceUpdates(
      this.priceFeedIds.values().toArray(),
    )

    const poolState: BrownFiPoolState = {
      address: poolAddress,
      token0: t0.toRToken,
      token1: t1.toRToken,
      reserve0: reserves[0],
      reserve1: reserves[1],
      kappa,
      fee: Number(fee),
      baseOraclePrice: 1n,
      quoteOraclePrice: 1n,
      decimalShift,
      qti,
      basePriceFeedId,
      quotePriceFeedId,
      updateFeeData: [`0x${priceFeedUpdateData.binary.data[0]}`],
    }

    this.poolState.set(poolAddress, poolState)
    return poolState
  }

  async getAllPools() {
    const allPairLength = (await this.multiCallAggregator.client.readContract({
      address: this.factory.address,
      abi: brownFiFactoryAbi,
      functionName: 'allPairsLength',
      args: [],
    })) as bigint

    const poolAddresses = (await this.multiCallAggregator.client.multicall({
      allowFailure: false,
      contracts: [...Array(Number(allPairLength)).keys()].map((idx) => ({
        address: this.factory.address,
        abi: brownFiFactoryAbi,
        functionName: 'allPairs',
        args: [idx],
      })),
    })) as Address[]

    const poolStates = await Promise.all(
      poolAddresses.map((poolAddress) => {
        return this.getPoolTokenPair(poolAddress)
      }),
    )
    return poolStates
  }

  async getPoolTokenPair(pool: Address) {
    const priceFeedContract =
      await this.multiCallAggregator.client.readContract({
        address: pool,
        abi: brownFiPairAbi,
        functionName: 'priceFeed',
      })

    const [basePriceFeedId, quotePriceFeedId, token0, token1] =
      await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: priceFeedContract,
            abi: pythPriceFeedAbi,
            functionName: 'baseTokenPriceId',
          },
          {
            address: priceFeedContract,
            abi: pythPriceFeedAbi,
            functionName: 'quoteTokenPriceId',
          },
          {
            address: pool,
            abi: brownFiPairAbi,
            functionName: 'token0',
          },
          {
            address: pool,
            abi: brownFiPairAbi,
            functionName: 'token1',
          },
        ],
      })
    return {
      token0,
      token1,
      address: pool,
      factory: this.factory.address,
      basePriceFeedId,
      quotePriceFeedId,
    }
  }

  private async fetchLatestPools() {
    await Promise.all(
      Array.from(this.poolState.values()).map(async (pool) =>
        this.addOrUpdatePool(
          pool.address,
          getAddress(pool.token0.address),
          getAddress(pool.token1.address),
        ),
      ),
    )
  }

  getPoolsForTokens(_tokensUnique: Token[]) {
    return { prefetched: [], fetching: [] }
  }

  getPoolsBetweenTokenSets(_tokensUnique1: Token[], _tokensUnique2: Token[]) {
    return { prefetched: [], fetching: [] }
  }

  getCurrentPoolCodes(): BrownFiPoolCode[] {
    if (
      Date.now() - this.priceWatcher.lastUpdateTime * 1_000 >
      this.acceptableStaleness
    ) {
      return []
    }
    const pools = Array.from(this.poolState.values())
    return pools.map((p) => this.getPoolCode(p))
  }

  private getPoolCode(pool: BrownFiPoolState): BrownFiPoolCode {
    return new BrownFiPoolCode(
      new BrownFiRPool(
        this.chainId,
        this.factory.router,
        pool.address,
        pool.token0,
        pool.token1,
        pool.reserve0,
        pool.reserve1,
        pool.kappa,
        pool.fee,
        pool.baseOraclePrice,
        pool.quoteOraclePrice,
        pool.decimalShift,
        pool.qti,
        pool.updateFeeData,
      ),
    )
  }

  private getPoolPriceFeedInfo = (baseFeedId: Hex, quoteFeedId: Hex) => {
    const pythFeedIds = PRICE_FEED_IDS[this.chainId]
    return {
      baseFeedInfo: pythFeedIds[baseFeedId],
      quoteFeedInfo: pythFeedIds[quoteFeedId],
    }
  }

  isStarted() {
    return this.started
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      watchedPools: this.watchedPools,
      poolStateCount: this.poolState.size,
      priceFeedIdCount: this.priceFeedIds.size,
      poolAddressesCount: this.poolAddresses.length,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.poolMap.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
        poolStateCount: this.poolState.size,
        priceFeedIdCount: this.priceFeedIds.size,
        poolAddressesCount: this.poolAddresses.length,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
