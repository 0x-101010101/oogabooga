import { SafePromise, reliableFetchJson } from '@oogabooga/utils'
import * as _ from 'radash'
import { BexCrocSwapPoolCode, Token } from 'sushi'
import { BexCrocSwapPool, RToken } from 'sushi/tines'
import invariant from 'tiny-invariant'
import { Address, PublicClient, getAddress, toHex } from 'viem'
import { Counter } from '../Counter'
import { LogFilter2 } from '../LogFilter2'
import { Logger, LogsMessageLevel } from '../Logger'
import { MultiCallAggregator } from '../MulticallAggregator'
import { PermanentCache } from '../PermanentCache'
import { TokenManager } from '../TokenManager'
import {
  FactoryBex,
  PoolCacheRecord,
  PoolData,
  PoolMetadata,
  poolDataResponseSchema,
  poolMetadataResponseSchema,
} from './types'

// interface PoolExtractor {
//   start(): Promise<void>
//   readonly isStarted: boolean
//   getPoolsForTokens(tokens: Token[]): Promise<PoolCode[]>
//   getPoolsBetweenTokenSets(
//     tokensA: Token[],
//     tokensB: Token[],
//   ): Promise<PoolCode[]>
//   getTokensPoolsQuantity(tokenMap: Map<string, Token>): void
// }

const poolIdx = [36001, 36002, 36003] as const

// Pools are limited to these 3 types
// const poolIdxFeesMap = {
//   36001: 0.0005,
//   36002: 0.003,
//   36003: 0.01,
// } satisfies Record<PoolIdx, number>

export class BexExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager

  readonly poolMap: Map<string, BexCrocSwapPoolCode> = new Map()

  readonly taskCounter: Counter
  readonly poolPermanentCache: PermanentCache<PoolCacheRecord>
  watchedPoolsCount = 0
  started = false

  constructor(
    client: PublicClient,
    readonly factories: FactoryBex[],
    cacheDir: string,
    readonly logFilter: LogFilter2,
    readonly logging = true,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator ?? new MultiCallAggregator(client)
    this.tokenManager =
      tokenManager ??
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `bexTokens-${this.multiCallAggregator.chainId}`,
      )

    this.taskCounter = new Counter(() => {
      // do nothing
    })

    this.poolPermanentCache = new PermanentCache<PoolCacheRecord>(
      cacheDir,
      `bexPools-${this.multiCallAggregator.chainId}`,
    )

    // TODO: add new filters to logFilter
  }

  async start() {
    const startTime = performance.now()

    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }

    // Get all the pools from the subgraph
    const poolMetadataWithFactories = await Promise.all(
      this.factories.map(async (factory) => {
        const [err, poolMetadata] = await this.getPoolMetadata(factory)
        // Fail-stop - initialization failed
        if (err) throw err

        return poolMetadata.map(
          (poolMetadatum) =>
            [factory, poolMetadatum] satisfies [FactoryBex, PoolMetadata],
        )
      }),
    ).then(_.flat)

    const poolMetadataWithKnownTokens = poolMetadataWithFactories
      .map(([factory, poolMetadata]) => {
        const baseToken = this.tokenManager.getKnownToken(poolMetadata.base)
        const quoteToken = this.tokenManager.getKnownToken(poolMetadata.quote)
        if (!baseToken || !quoteToken) return 'HAS_UNKNOWN_TOKENS'
        return [factory, poolMetadata, baseToken, quoteToken] as const
      })
      .filter((pool) => pool !== 'HAS_UNKNOWN_TOKENS')

    // Only query pools with known tokens
    const poolsWithMetadata = await Promise.all(
      poolMetadataWithKnownTokens.map(
        async ([factory, poolMetadata, baseToken, quoteToken]) => {
          const [err, poolData] = await this.getPoolData(factory, poolMetadata)
          // Fail-stop - initialization failed
          if (err) throw err

          return [
            factory,
            poolMetadata,
            baseToken,
            quoteToken,
            poolData,
          ] satisfies [FactoryBex, PoolMetadata, Token, Token, PoolData]
        },
      ),
    )

    // Initialize all RPool and PoolCode objects
    const poolCodes = poolsWithMetadata
      // TODO: Consider pools without liquidity
      .map(([factory, poolMetadata, baseToken, quoteToken, poolData]) => {
        const pool = new BexCrocSwapPool(
          poolMetadata.address,
          baseToken.toRToken,
          quoteToken.toRToken,
          poolData.feeRate,
          // TODO: check that it should be absolute value here
          BigInt(Math.abs(poolData.baseTvl)),
          BigInt(Math.abs(poolData.quoteTvl)),
          poolMetadata.poolIdx,
        )
        return new BexCrocSwapPoolCode(pool, factory.provider)
      })

    // Save all pool codes to local state
    poolCodes.reduce(
      (poolMap, poolCode) =>
        poolMap.set(
          this.computeUniqueId(
            poolCode.pool.address,
            poolCode.pool.token0.address as Address,
            poolCode.pool.token1.address as Address,
            poolCode.pool.poolIdx,
          ),
          poolCode,
        ),
      this.poolMap,
    )

    this.watchedPoolsCount = this.poolMap.size
    this.log(
      'info',
      `BexExtractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.watchedPoolsCount} pools)`,
    )
    this.started = true

    setInterval(() => this.updatePools(), 3000)
  }

  log(logMessageLevel: LogsMessageLevel, msg: string, err?: unknown) {
    if (this.logging)
      Logger.msg(this.multiCallAggregator.chainId, msg, logMessageLevel, err)
  }

  computeUniqueId(
    address: Address,
    base: Address,
    quote: Address,
    poolIdx: number,
  ) {
    return `${address.toLowerCase()}-${base.toLowerCase()}-${quote.toLowerCase()}-${poolIdx}`
  }

  // Gets all the possible pools for a token pair by checking all the combinations
  // TODO: implement fetching of unknown pools
  getPoolsForTokenPair(tokenA: Token, tokenB: Token): BexCrocSwapPoolCode[] {
    // Sort in the correct order before computing id
    const [baseToken, quoteToken] = tokenA.sortsBefore(tokenB)
      ? [tokenA, tokenB]
      : [tokenB, tokenA]

    const factoryPoolIdxPairCombinations = this.factories.flatMap((factory) =>
      poolIdx.map((poolIdx) => [factory.beraCrocMultiSwap, poolIdx] as const),
    )

    return factoryPoolIdxPairCombinations
      .map(([address, poolIdx]) =>
        this.poolMap.get(
          this.computeUniqueId(
            address,
            baseToken.address,
            quoteToken.address,
            poolIdx,
          ),
        ),
      )
      .filter((pool) => pool !== undefined)
  }

  // Assumes the tokens are unique
  getPoolsForTokens(tokens: Token[]): {
    prefetched: BexCrocSwapPoolCode[]
    fetching: Promise<BexCrocSwapPoolCode | undefined>[]
  } {
    // Cache tokens
    tokens.forEach((token) => this.tokenManager.findToken(token.address))
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as const),
    )
    const poolCodes = tokenPairs.flatMap(([tokenA, tokenB]) =>
      this.getPoolsForTokenPair(tokenA, tokenB),
    )
    return {
      prefetched: poolCodes,
      // TODO: implement fetching
      fetching: [],
    }
  }

  async updatePools(): Promise<void> {
    await Promise.all(
      [...this.poolMap.values()].map(async ({ pool }) => {
        const factory = this.getFactory(pool.address)
        invariant(factory, 'Factory must always be found')

        const [err, poolData] = await this.getPoolData(factory, {
          address: pool.address,
          base: getAddress(pool.token0.address),
          quote: getAddress(pool.token1.address),
          poolIdx: pool.poolIdx,
        })

        // Fail-silent - log error and continue. Can try again on next iteration
        if (err) {
          return this.log(
            'error',
            `Error updating pool data-${pool.uniqueID()}`,
            err,
          )
        }

        pool.updateReserves(BigInt(poolData.baseTvl), BigInt(poolData.quoteTvl))
      }),
    )
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: BexCrocSwapPoolCode[]
    fetching: Promise<BexCrocSwapPoolCode | undefined>[]
  } {
    // Cache tokens
    tokensA.forEach((token) => this.tokenManager.findToken(token.address))
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as const),
    )

    const poolCodes = tokenPairs.flatMap(([tokenA, tokenB]) =>
      this.getPoolsForTokenPair(tokenA, tokenB),
    )
    return {
      prefetched: poolCodes,
      // TODO: implement fetching
      fetching: [],
    }
  }
  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) ?? 0
      tokenMap.set(token as Token, num + 1)
    }
    for (const poolCode of this.poolMap.values()) {
      add(poolCode.pool.token0)
      add(poolCode.pool.token1)
    }
  }

  getCurrentPoolCodes(): BexCrocSwapPoolCode[] {
    // TODO: add status checks
    return Array.from(this.poolMap.values())
  }

  private getFactory(
    beraCrocMultiSwapAddress: Address,
  ): FactoryBex | undefined {
    return this.factories.find(
      (factory) =>
        factory.beraCrocMultiSwap.toLowerCase() ===
        beraCrocMultiSwapAddress.toLowerCase(),
    )
  }

  private async getPoolMetadata(
    factory: FactoryBex,
  ): SafePromise<PoolMetadata[]> {
    const [err, res] = await reliableFetchJson(
      poolMetadataResponseSchema,
      factory.subgraphUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `{
        pools(first: 500) {
          base
          quote
          poolIdx
        }
      }`,
        }),
      },
    )

    if (err) return [err, undefined]

    const poolMetadata = res.data.pools.map((data) => ({
      ...data,
      address: factory.beraCrocMultiSwap,
    }))

    return [undefined, poolMetadata]
  }

  private async getPoolData(
    factory: FactoryBex,
    poolMetadata: PoolMetadata,
  ): SafePromise<PoolData> {
    const searchParams = new URLSearchParams({
      chainId: toHex(this.multiCallAggregator.chainId),
      base: poolMetadata.base,
      quote: poolMetadata.quote,
      poolIdx: poolMetadata.poolIdx.toString(),
    }).toString()

    const [err, res] = await reliableFetchJson(
      poolDataResponseSchema,
      `${factory.indexerUrl}?${searchParams}`,
    )
    if (err) return [err, undefined]

    return [undefined, res?.data]
  }

  get isStarted() {
    return this.started
  }
}
