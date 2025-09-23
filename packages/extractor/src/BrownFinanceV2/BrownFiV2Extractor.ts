import { AddressMap, loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { z } from '@oogabooga/core/zod'
import { type BrownFiV2ChainId, PYTH_BASE_URL } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { containsToken } from '@oogabooga/graph/currency'
import { BrownFiV2PoolCode } from '@oogabooga/graph/router'
import { BrownFiV2RPool } from '@oogabooga/graph/tines'
import { HermesClient } from '@pythnetwork/hermes-client'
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
import type { PythPriceWatcher } from '../PythPriceWatcher/PythPriceWatcher.js'
import type { PriceResSchema } from '../PythPriceWatcher/pyth.schema.js'
import type { TokenManager } from '../TokenManager.js'
import { FactoryV2Abi, PairV2Abi } from './BrownFiV2.abi.js'
import { brownFiV2Events } from './BrownFiV2Events.js'
import { BrownFiV2PriceDataSchema } from './schema.js'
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
  readonly pythConnection: HermesClient
  private priceWatcher: PythPriceWatcher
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
    priceWatcher: PythPriceWatcher,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.chainId = multiCallAggregator.chainId as BrownFiV2ChainId
    this.tokenManager = tokenManager
    this.pythConnection = new HermesClient(PYTH_BASE_URL, {})

    this.factory = factory
    this.logFilter = logFilter
    this.priceWatcher = priceWatcher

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
    if (this.factory.updatePriceFromApi) {
      this.priceWatcher.addCallback(this.handlePriceUpdate)
    }

    if (this.factory.updatePriceFromApi) {
      // start a price updater loop
      loopInterval(
        () => this.updateAssetPricesFromApi(),
        this.factory.priceUpdateInterval,
      )
    }

    logger.extractorInfo(
      `BrownFiV2 Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )

    this.started = true
  }

  private handlePriceUpdate = (priceRes: z.infer<typeof PriceResSchema>) => {
    if (this.poolState.size === 0) return

    for (const { id, price } of priceRes.parsed) {
      const feedId: Hex = `0x${id}`

      const asset = this.priceWatcher.poolToFeedIdMap.get(feedId)
      if (!asset) continue

      for (const pc of this.poolState.values()) {
        pc.updateFeeData = `0x${priceRes.binary.data[0]}`
        if (!this.factory.updatePriceFromApi) {
          const newPrice = price.price
          const expo = BigInt(price.expo)
          if (feedId === pc.priceFeedId0) {
            pc.price0 = this.fullMathMulDiv(2n ** 64n, newPrice, 10n ** -expo)
          }
          if (feedId === pc.priceFeedId1) {
            pc.price1 = this.fullMathMulDiv(2n ** 64n, newPrice, 10n ** -expo)
          }
        }
      }
    }
  }

  /**
   * Implements Solidity's FullMath.mulDiv function
   * @param a First multiplicand
   * @param b Second multiplicand
   * @param denominator Divisor
   * @returns (a * b) / denominator with overflow protection
   */
  private fullMathMulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    // Handle division by zero
    if (denominator === 0n) {
      throw new Error('FullMath: DIVISION_BY_ZERO')
    }

    // Handle overflow: if a * b overflows, we need to check before division
    // In Solidity, this would revert on overflow
    const product = a * b

    // Check if the result is less than a (overflow check)
    if (a !== 0n && product / a !== b) {
      throw new Error('FullMath: OVERFLOW')
    }

    // Perform the division
    return product / denominator
  }

  private async updateAssetPricesFromApi() {
    const apiRequests = this.poolState
      .values()
      .toArray()
      .map((p) =>
        reliableFetchJson(
          BrownFiV2PriceDataSchema,
          new Request(
            `${this.factory.brownFiV2BaseEndpoint}?chainId=${this.chainId}&tokenA=${p.token0.address}&tokenB=${p.token1.address}`,
          ),
        ),
      )

    const responses = await Promise.allSettled(apiRequests)

    this.poolState
      .values()
      .toArray()
      .forEach((p, i) => {
        const response = responses[i]
        if (response.status === 'fulfilled') {
          const [error, result] = response.value
          if (error) {
            logger.warning(
              'BrownFiV2 Extractor: Failed to update asset prices',
              {
                error: error,
                url: `${this.factory.brownFiV2BaseEndpoint}?chainId=${this.chainId}&tokenA=${p.token0.address}&tokenB=${p.token1.address}`,
              },
            )
            return
          }
          p.price0 = result.price0
          p.price1 = result.price1
          p.updateFeeData = result.updateData
          this.poolState.set(p.address, p)
        }
        if (response.status === 'rejected') {
          logger.warning('BrownFiV2 Extractor: Failed to update asset prices', {
            error: response.reason,
            url: `${this.factory.brownFiV2BaseEndpoint}?chainId=${this.chainId}&tokenA=${p.token0.address}&tokenB=${p.token1.address}`,
          })
          return
        }
      })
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

  async getPool(pool: Address): Promise<BrownFiV2PoolState> {
    const [token0Result, token1Result, reserves, kappa, lambda, fee] =
      await this.client.multicall({
        contracts: [
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'token0',
          },
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'token1',
          },
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'getReserves',
          },
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'k',
          },
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'lambda',
          },
          {
            address: pool,
            abi: PairV2Abi,
            functionName: 'fee',
          },
        ],
      })

    if (token0Result.error || token1Result.error) {
      throw new Error(`Failed to get tokens for pool: ${pool}`)
    }

    const token0Address = token0Result.result
    const token1Address = token1Result.result

    const token0 = await this.tokenManager.findToken(token0Address)
    const token1 = await this.tokenManager.findToken(token1Address)

    if (!token0 || !token1) {
      throw new Error(`Failed to initialize tokens for pool: ${pool}`)
    }

    const [priceFeedId0Result, priceFeedId1Result] =
      await this.client.multicall({
        contracts: [
          {
            address: this.factory.address,
            abi: FactoryV2Abi,
            functionName: 'priceFeedIds',
            args: [token0Address],
          },
          {
            address: this.factory.address,
            abi: FactoryV2Abi,
            functionName: 'priceFeedIds',
            args: [token1Address],
          },
        ],
      })

    if (priceFeedId0Result.error || priceFeedId1Result.error) {
      throw new Error(`Failed to get price feed ids for pool: ${pool}`)
    }

    const priceFeedId0 = priceFeedId0Result.result
    const priceFeedId1 = priceFeedId1Result.result

    this.priceWatcher.addFeedAssetPair(token0Address, priceFeedId0)
    this.priceWatcher.addFeedAssetPair(token1Address, priceFeedId1)

    this.priceFeedIds.add(priceFeedId0)
    this.priceFeedIds.add(priceFeedId1)

    const priceFeedUpdateData = await this.pythConnection.getLatestPriceUpdates(
      this.priceFeedIds.values().toArray(),
    )

    if (reserves.error) {
      throw new Error(`Failed to get reserves for pool: ${pool}`)
    }

    if (kappa.error || lambda.error || fee.error) {
      throw new Error(`Failed to get kappa, lambda, or fee for pool: ${pool}`)
    }

    return {
      address: pool,
      token0: token0.toRToken,
      token1: token1.toRToken,
      reserve0: reserves.result?.[0],
      reserve1: reserves.result?.[1],
      kappa: kappa.result,
      lambda: lambda.result,
      fee: fee.result,
      price0: 0n, // Will be updated by price watcher
      price1: 0n, // Will be updated by price watcher
      priceFeedId0: priceFeedId0,
      priceFeedId1: priceFeedId1,
      updateFeeData: `0x${priceFeedUpdateData.binary.data[0]}`,
    }
  }

  async addOrUpdatePool(pool: Address): Promise<void> {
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
    const allPairLength = await this.client.readContract({
      address: this.factory.address,
      abi: FactoryV2Abi,
      functionName: 'allPairsLength',
      args: [],
    })

    const poolAddresses = await this.client.multicall({
      allowFailure: false,
      contracts: [...Array(Number(allPairLength)).keys()].map(
        (idx) =>
          ({
            address: this.factory.address,
            abi: FactoryV2Abi,
            functionName: 'allPairs',
            args: [idx],
          }) as const,
      ),
    })

    const poolStates = await Promise.all(
      poolAddresses.map((poolAddress: Address) => {
        return this.getPool(poolAddress)
      }),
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
    if (
      Date.now() - this.priceWatcher.lastUpdateTime * 1_000 >
      this.acceptableStaleness
    ) {
      logger.warning('BrownFiV2 Extractor: Price watcher is stale', {
        lastUpdateTime: this.priceWatcher.lastUpdateTime,
        acceptableStaleness: this.acceptableStaleness,
      })
      return []
    }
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
