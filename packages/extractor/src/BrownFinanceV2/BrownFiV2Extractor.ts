import { AddressMap, loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { z } from '@oogabooga/core/zod'
import type { BrownFiV2ChainId } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { containsToken } from '@oogabooga/graph/currency'
import { BrownFiV2PoolCode } from '@oogabooga/graph/router'
import { BrownFiV2RPool } from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  getAddress,
  type Hex,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../Bex/types.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import type { MultiCallAggregator } from '../MulticallAggregator.js'
import type { TokenManager } from '../TokenManager.js'
import { PairV2Abi } from './BrownFiV2.abi.js'
import { brownFiV2Events } from './BrownFiV2Events.js'
import { BrownFiV2PoolSchema } from './schema.js'
import type { BrownFiV2Factory, BrownFiV2PoolState } from './types.js'

const IS_DEV = process.env.NODE_ENV === 'development'

export class BrownFiV2Extractor {
  readonly tokenManager: TokenManager
  public readonly chainId: BrownFiV2ChainId
  readonly client: PublicClient
  readonly factory: BrownFiV2Factory

  readonly poolState: AddressMap<BrownFiV2PoolState> = new AddressMap()
  readonly priceFeedIds: Set<Hex> = new Set()

  readonly logFilter: LogFilter2
  public watchedPools = 0
  public started = false
  readonly acceptableStaleness = 5_000 // 5 s

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('BrownFiV2')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    multiCallAggregator: MultiCallAggregator,
    factory: BrownFiV2Factory,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.chainId = multiCallAggregator.chainId as BrownFiV2ChainId
    this.tokenManager = tokenManager

    this.factory = factory
    this.logFilter = logFilter

    logFilter.addFilter(brownFiV2Events, (logs?: Log[]) => {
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
        `BrownFiV2 Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()
    if (IS_DEV) {
      logger.debug(
        'BrownFiV2 Extractor: Fetched pools',
        Array.from(this.poolState.values()),
      )
      logger.debug('BrownFiV2 Extractor: Current block number', {
        blockNumber: await this.client.getBlockNumber(),
      })
    }
    // start a price updater loop
    loopInterval(
      () => this.updateAssetPricesFromApi(),
      this.factory.priceUpdateInterval,
    )

    logger.extractorInfo(
      `BrownFiV2 Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )

    this.started = true
  }

  private async updateAssetPricesFromApi() {
    const [error, pools] = await reliableFetchJson(
      BrownFiV2PoolSchema,
      new Request(
        `${this.factory.brownFiV2BaseEndpoint}/pools?chainId=${this.chainId}`,
      ),
    )

    if (error) {
      logger.warning('BrownFiV2 Extractor: Failed to update asset prices', {
        error: error,
        url: `${this.factory.brownFiV2BaseEndpoint}/pools?chainId=${this.chainId}`,
      })
      return
    }

    for (const pool of pools) {
      const poolTracker = this.poolState.get(pool.address)
      if (!poolTracker) {
        logger.warning('BrownFiV2 Extractor: Pool not found', {
          address: pool.address,
        })
        continue
      }

      // Update prices
      poolTracker.price0 = pool.price0
      poolTracker.price1 = pool.price1
      poolTracker.updateFeeData = pool.updateData

      // Update reserves from API (convert from number to bigint with decimals)
      const newReserve0 = BigInt(
        Math.floor(pool.reserve0 * 10 ** pool.token0.decimals),
      )
      const newReserve1 = BigInt(
        Math.floor(pool.reserve1 * 10 ** pool.token1.decimals),
      )
      poolTracker.reserve0 = newReserve0
      poolTracker.reserve1 = newReserve1

      this.poolState.set(poolTracker.address, poolTracker)
    }
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('BrownFiV2 Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    const poolTracker = this.poolState.get(log.address)
    if (!poolTracker) {
      this.addOrUpdatePool(log.address)
      return 'eventIgnore'
    }

    if (log.removed) {
      this.addOrUpdatePool(poolTracker.address)
      return 'eventRemoved'
    }

    const { args, eventName } = decodeEventLog({
      abi: brownFiV2Events,
      data: log.data,
      topics: log.topics,
    })
    switch (eventName) {
      case 'Sync': {
        poolTracker.reserve0 = args.reserve0
        poolTracker.reserve1 = args.reserve1
        this.poolState.set(poolTracker.address, poolTracker)
        return 'eventKnown'
      }
      default:
        throw eventName satisfies never
    }
  }

  async addPoolsFromFactory() {
    try {
      const poolStates = await this.getAllPools()

      const promises = poolStates.map(async (pool) => {
        this.poolState.set(pool.address, pool)
        ++this.watchedPools
      })

      await Promise.allSettled(promises)

      logger.info(`BrownFiV2 Extractor: Found ${poolStates.length} pools`)
    } catch (e) {
      logger.extractorError(`BrownFiV2 fetching pools from factory failed`, e)
      return
    }
  }

  private async processApiPool(
    apiPool: z.infer<typeof BrownFiV2PoolSchema>[number],
  ): Promise<BrownFiV2PoolState> {
    const poolAddress = getAddress(apiPool.address)

    // Extract token addresses from API response
    const token0Address = getAddress(apiPool.token0.address)
    const token1Address = getAddress(apiPool.token1.address)

    const token0 = await this.tokenManager.findToken(token0Address)
    const token1 = await this.tokenManager.findToken(token1Address)

    if (!token0 || !token1) {
      throw new Error(`Failed to initialize tokens for pool: ${poolAddress}`)
    }

    // Extract priceFeedIds from API response
    // API returns priceFeedId as hex string (e.g., "0x6ec879b1...")
    const priceFeedId0 = apiPool.token0.priceFeedId as Hex
    const priceFeedId1 = apiPool.token1.priceFeedId as Hex

    this.priceFeedIds.add(priceFeedId0)
    this.priceFeedIds.add(priceFeedId1)

    // Convert reserves from API (numbers) to bigint (scaled by token decimals)
    // API returns reserves as numbers, need to multiply by 10^decimals
    const reserve0 = BigInt(
      Math.floor(apiPool.reserve0 * 10 ** apiPool.token0.decimals),
    )
    const reserve1 = BigInt(
      Math.floor(apiPool.reserve1 * 10 ** apiPool.token1.decimals),
    )

    // Still need to fetch kappa, lambda, and fee from on-chain
    const [kappa, lambda, fee] = await this.client.multicall({
      contracts: [
        {
          address: poolAddress,
          abi: PairV2Abi,
          functionName: 'k',
        },
        {
          address: poolAddress,
          abi: PairV2Abi,
          functionName: 'lambda',
        },
        {
          address: poolAddress,
          abi: PairV2Abi,
          functionName: 'fee',
        },
      ],
    })

    if (kappa.error || lambda.error || fee.error) {
      throw new Error(
        `Failed to get kappa, lambda, or fee for pool: ${poolAddress}`,
      )
    }

    return {
      address: poolAddress,
      token0: token0.toRToken,
      token1: token1.toRToken,
      reserve0: reserve0,
      reserve1: reserve1,
      kappa: kappa.result,
      lambda: lambda.result,
      fee: fee.result,
      price0: 0n, // Will be updated by price watcher
      price1: 0n, // Will be updated by price watcher
      priceFeedId0: priceFeedId0,
      priceFeedId1: priceFeedId1,
      updateFeeData: apiPool.updateData as Hex,
    }
  }

  async getPool(pool: Address): Promise<BrownFiV2PoolState> {
    // Fetch pool data from BrownFi API
    const [apiError, apiPools] = await reliableFetchJson(
      BrownFiV2PoolSchema,
      new Request(
        `${this.factory.brownFiV2BaseEndpoint}/pools?chainId=${this.chainId}`,
      ),
    )

    if (apiError) {
      throw new Error(`Failed to fetch pools from API: ${apiError}`)
    }

    const apiPool = apiPools.find(
      (p) => getAddress(p.address) === getAddress(pool),
    )
    if (!apiPool) {
      throw new Error(`Pool ${pool} not found in API response`)
    }

    return this.processApiPool(apiPool)
  }

  async addOrUpdatePool(pool: Address): Promise<void> {
    // Skip blacklisted pools
    const isBlacklisted = this.factory.blacklistPools.some(
      (addr) => getAddress(addr) === getAddress(pool),
    )
    if (isBlacklisted) {
      return
    }

    const factory = await this.client.readContract({
      address: pool,
      abi: PairV2Abi,
      functionName: 'factory',
    })

    if (getAddress(factory) !== getAddress(this.factory.address)) {
      return
    }

    try {
      const poolState = await this.getPool(pool)

      if (!this.poolState.has(pool)) {
        this.poolState.set(pool, poolState)
      }
      ++this.watchedPools
    } catch (e) {
      logger.extractorError(
        `BrownFiV2 pool ${pool} on-chain data fetching failed`,
        e,
      )
      return
    }
  }

  async getAllPools(): Promise<BrownFiV2PoolState[]> {
    // Fetch all pools from BrownFi API
    const [apiError, apiPools] = await reliableFetchJson(
      BrownFiV2PoolSchema,
      new Request(
        `${this.factory.brownFiV2BaseEndpoint}/pools?chainId=${this.chainId}`,
      ),
    )

    if (apiError) {
      throw new Error(`Failed to fetch pools from API: ${apiError}`)
    }

    // Filter out blacklisted pools
    const blacklistSet = new Set(
      this.factory.blacklistPools.map((addr) => getAddress(addr)),
    )
    const filteredPools = apiPools.filter(
      (pool) => !blacklistSet.has(getAddress(pool.address)),
    )

    // Process all pools from API
    const poolStates = await Promise.all(
      filteredPools.map((apiPool) => this.processApiPool(apiPool)),
    )

    return poolStates
  }

  private async fetchLatestPools() {
    await Promise.all(
      Array.from(this.poolState.values()).map(async (pool) =>
        this.addOrUpdatePool(pool.address),
      ),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: BrownFiV2PoolCode[]
    fetching: Promise<BrownFiV2PoolCode>[]
  } {
    const prefetched = this.getCurrentPoolCodes().filter((poolCode) => {
      const tokens0hasToken0 = containsToken(tokens0, poolCode.pool.token0)
      const tokens1HasToken1 = containsToken(tokens1, poolCode.pool.token1)
      if (tokens0hasToken0 && tokens1HasToken1) return true

      const tokens0hasToken1 = containsToken(tokens0, poolCode.pool.token1)
      const tokens1HasToken0 = containsToken(tokens1, poolCode.pool.token0)
      return tokens0hasToken1 && tokens1HasToken0
    })

    return {
      prefetched,
      // Not going to fetch on-demand
      fetching: [],
    }
  }

  getCurrentPoolCodes(): BrownFiV2PoolCode[] {
    const pools = Array.from(this.poolState.values())
    return pools.map((p) => this.getPoolCode(p))
  }

  private getPoolCode(pool: BrownFiV2PoolState): BrownFiV2PoolCode {
    return new BrownFiV2PoolCode(
      new BrownFiV2RPool(
        this.chainId,
        this.factory.router,
        pool.address,
        pool.token0,
        pool.token1,
        pool.price0,
        pool.price1,
        pool.reserve0,
        pool.reserve1,
        pool.kappa,
        pool.lambda,
        pool.fee,
        pool.updateFeeData,
      ),
    )
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolState.size, {
      watchedPools: this.watchedPools,
      priceFeedIdCount: this.priceFeedIds.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.poolState.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolState.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
        priceFeedIdCount: this.priceFeedIds.size,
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
