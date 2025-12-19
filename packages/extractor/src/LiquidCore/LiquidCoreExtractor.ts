import { AddressMap, loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidCoreChainId } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { containsToken } from '@oogabooga/graph/currency'
import { LiquidCorePoolCode } from '@oogabooga/graph/router'
import { LiquidCoreRPool } from '@oogabooga/graph/tines'
import { type Address, getAddress, type PublicClient } from 'viem'
import { MemoryProfiler } from '../MemoryProfiler.js'
import type { MultiCallAggregator } from '../MulticallAggregator.js'
import type { TokenManager } from '../TokenManager.js'
import { PairAbi } from './LiquidCore.abi.js'
import { LiquidCoreQuoteResponseSchema } from './schema.js'
import type { LiquidCoreFactory, LiquidCorePoolState } from './types.js'

const IS_DEV = process.env.NODE_ENV === 'development'
const QUOTE_AMOUNTS = [1, 5, 10, 50, 100, 500, 1000, 5000, 10000] // Amounts to fetch quotes for

export class LiquidCoreExtractor {
  readonly tokenManager: TokenManager
  public readonly chainId: LiquidCoreChainId
  readonly client: PublicClient
  readonly factory: LiquidCoreFactory

  readonly poolState: AddressMap<LiquidCorePoolState> = new AddressMap()

  public watchedPools = 0
  public started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('LiquidCore')

  constructor(
    client: PublicClient,
    multiCallAggregator: MultiCallAggregator,
    factory: LiquidCoreFactory,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.chainId = multiCallAggregator.chainId as LiquidCoreChainId
    this.tokenManager = tokenManager

    this.factory = factory
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()
    if (IS_DEV) {
      logger.debug(
        'LiquidCore Extractor: Fetched pools',
        Array.from(this.poolState.values()),
      )
      logger.debug('LiquidCore Extractor: Current block number', {
        blockNumber: await this.client.getBlockNumber(),
      })
    }

    // start a quote updater loop
    loopInterval(
      () => this.updateQuotesFromApi(),
      this.factory.quoteUpdateInterval,
    )

    logger.extractorInfo(
      `LiquidCore Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )

    this.started = true
  }

  private async updateQuotesFromApi() {
    // Update quotes for all pools
    const pools = Array.from(this.poolState.values())
    await Promise.allSettled(
      pools.map(async (pool) => {
        try {
          await this.fetchQuotesForPool(pool)
        } catch (e) {
          logger.warning('LiquidCore Extractor: Failed to update quotes', {
            pool: pool.address,
            error: e,
          })
        }
      }),
    )
  }

  private async fetchQuotesForPool(pool: LiquidCorePoolState) {
    const tokenInAddress = pool.token0.address
    const tokenOutAddress = pool.token1.address
    const amountsStr = QUOTE_AMOUNTS.join(',')

    const url = `${this.factory.liquidCoreBaseEndpoint}/quote?tokenIn=${tokenInAddress}&tokenOut=${tokenOutAddress}&amountIn=${amountsStr}`

    const [error, response] = await reliableFetchJson(
      LiquidCoreQuoteResponseSchema,
      new Request(url),
    )

    if (error) {
      logger.warning('LiquidCore Extractor: Failed to fetch quotes', {
        error: error,
        url: url,
        pool: pool.address,
      })
      return
    }

    if (!response.success || !response.data.quotes.length) {
      logger.warning('LiquidCore Extractor: No quotes in response', {
        url: url,
        pool: pool.address,
      })
      return
    }

    // Find the quote for this pool
    const quote = response.data.quotes.find(
      (q) => getAddress(q.poolAddress) === getAddress(pool.address),
    )

    if (!quote) {
      logger.warning('LiquidCore Extractor: Quote not found for pool', {
        pool: pool.address,
        availablePools: response.data.quotes.map((q) => q.poolAddress),
      })
      return
    }

    // Update pool with new quotes
    const token0Decimals = pool.token0.decimals
    const token1Decimals = pool.token1.decimals
    pool.quotes = quote.amounts.map((q) => ({
      amountIn: BigInt(Math.floor(q.amountIn * 10 ** token0Decimals)),
      amountOut: BigInt(Math.floor(q.amountOut * 10 ** token1Decimals)),
    }))
    this.poolState.set(pool.address, pool)
  }

  async addPoolsFromFactory() {
    try {
      const poolStates = await this.getAllPools()

      const promises = poolStates.map(async (pool) => {
        this.poolState.set(pool.address, pool)
        ++this.watchedPools
        // Fetch initial quotes
        await this.fetchQuotesForPool(pool)
      })

      await Promise.allSettled(promises)

      logger.info(`LiquidCore Extractor: Found ${poolStates.length} pools`)
    } catch (e) {
      logger.extractorError(`LiquidCore fetching pools from factory failed`, e)
      return
    }
  }

  async getPool(pool: Address): Promise<LiquidCorePoolState> {
    const [getTokensResult] = await this.client.multicall({
      contracts: [
        {
          address: pool,
          abi: PairAbi,
          functionName: 'getTokens',
        },
      ],
    })

    if (getTokensResult.error) {
      throw new Error(`Failed to get tokens for pool: ${pool}`)
    }

    const [token0Address, token1Address] = getTokensResult.result as [
      Address,
      Address,
    ]

    const token0 = await this.tokenManager.findToken(token0Address)
    const token1 = await this.tokenManager.findToken(token1Address)

    if (!token0 || !token1) {
      throw new Error(`Failed to initialize tokens for pool: ${pool}`)
    }

    return {
      address: pool,
      token0: token0.toRToken,
      token1: token1.toRToken,
      quotes: [], // Will be populated by fetchQuotesForPool
    }
  }

  async addOrUpdatePool(pool: Address): Promise<void> {
    // Check if pool is in whitelist
    if (!this.factory.poolWhitelist.includes(pool)) {
      return
    }

    try {
      const poolState = await this.getPool(pool)

      if (!this.poolState.has(pool)) {
        this.poolState.set(pool, poolState)
      }
      ++this.watchedPools
      // Fetch quotes for the pool
      await this.fetchQuotesForPool(poolState)
    } catch (e) {
      logger.extractorError(
        `LiquidCore pool ${pool} on-chain data fetching failed`,
        e,
      )
      return
    }
  }

  async getAllPools(): Promise<LiquidCorePoolState[]> {
    // Use whitelisted pools instead of fetching from factory
    const poolStates = await Promise.all(
      this.factory.poolWhitelist.map((poolAddress: Address) => {
        return this.getPool(poolAddress)
      }),
    )
    return poolStates
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: LiquidCorePoolCode[]
    fetching: Promise<LiquidCorePoolCode>[]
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

  getCurrentPoolCodes(): LiquidCorePoolCode[] {
    const pools = Array.from(this.poolState.values())
    return pools
      .filter((p) => p.quotes.length > 0) // Only return pools with quotes
      .map((p) => this.getPoolCode(p))
  }

  private getPoolCode(pool: LiquidCorePoolState): LiquidCorePoolCode {
    return new LiquidCorePoolCode(
      new LiquidCoreRPool(
        this.chainId,
        pool.address,
        pool.token0,
        pool.token1,
        pool.quotes,
      ),
    )
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolState.size, {
      watchedPools: this.watchedPools,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.poolState.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolState.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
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
