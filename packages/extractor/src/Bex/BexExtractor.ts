import {
  SafePromise,
  reliableFetchJson,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/utils'
import * as _ from 'radash'
import { BexCrocSwapPoolCode, Token, WNATIVE_ADDRESS } from 'sushi'
import {
  BexCrocSwapRPool,
  PoolIdx,
  PoolIdxList,
  RToken,
  isValidPoolIdx,
} from 'sushi/tines'
import invariant from 'tiny-invariant'
import {
  Address,
  Log,
  PublicClient,
  decodeAbiParameters,
  decodeEventLog,
  getAddress,
  toHex,
  zeroAddress,
} from 'viem'
import { Counter } from '../Counter'
import { LogFilter2 } from '../LogFilter2'
import { Logger, LogsMessageLevel } from '../Logger'
import { MultiCallAggregator } from '../MulticallAggregator'
import { PermanentCache } from '../PermanentCache'
import { TokenManager } from '../TokenManager'
import { CrocSwapMath } from './BexMath'
import { BexCrocEventAbi, CrocWarmCmdInputAbiParameters } from './CrocEvent.abi'
import { CROC_QUERY_ABI } from './CrocQuery.abi'
import { isValidProtocolCmd, protocolCmds } from './constants'
import {
  EventType,
  FactoryBex,
  PoolCacheRecord,
  PoolData,
  PoolMetadata,
  poolDataIndexerResponseSchema,
  poolMetadataResponseSchema,
} from './types'

/**
 * TODO: List
 * - Find more pools
 * - Ways to check if pool exists
 * - Pool concurrency
 */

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
  }

  async start() {
    const startTime = performance.now()

    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }

    // Get all the pools from the subgraph
    const poolMetadataWithFactories = await Promise.all(
      this.factories.map(async (factory) => {
        const [err, poolMetadata] = await this.queryPoolMetadata(factory)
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
    const poolsWithData = await Promise.all(
      poolMetadataWithKnownTokens.map(
        async ([factory, poolMetadata, baseToken, quoteToken]) => {
          const [err, poolData] = await this.queryPoolDataOnChain(
            factory,
            poolMetadata,
          )
          // Fail-stop - initialization failed
          if (err) throw err
          // Fail-stop - initialization failed due to pool not found
          // Pools are expected to be found on initialization
          if (poolData === undefined) throw new Error('Pool not found')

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

    // Fail-stop - initialization failed
    if (poolsWithData.length === 0) throw new Error('BEX: no pools found')

    // Initialize all RPool and PoolCode objects
    const poolCodes = poolsWithData.map(
      ([factory, poolMetadata, baseToken, quoteToken, poolData]) => {
        const pool = new BexCrocSwapRPool(
          poolMetadata.address,
          baseToken.toRToken,
          quoteToken.toRToken,
          poolData.baseReserve,
          poolData.quoteReserve,
          poolMetadata.poolIdx,
          factory.beraCrocMultiSwap,
        )
        return new BexCrocSwapPoolCode(pool, factory.provider)
      },
    )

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

    setInterval(() => this.updatePools(), 3 * 60 * 1000)

    // TODO: Move it back to constructor once concurrency is enabled
    this.logFilter.addFilter(BexCrocEventAbi, (logs?: Log[]) => {
      if (!logs) {
        this.log('warning', 'Log collecting failed. Pools refetching')
        return this.updatePools()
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

      const blockNumber =
        logs.length > 0
          ? Number(logs[logs.length - 1].blockNumber || 0)
          : '<undefined>'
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

      this.log(
        'info',
        `Block ${blockNumber} ${logs.length} logs (${eventInfo}), jobs: ${this.taskCounter.counter}`,
      )
    })
  }

  private processLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: BexCrocEventAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'CrocWarmCmd': {
        const { baseFlow, quoteFlow, input } = args
        const [protocolCmd, base, quote, _poolIdx] = decodeAbiParameters(
          CrocWarmCmdInputAbiParameters,
          input,
        )

        const poolIdx = Number(_poolIdx)
        if (!isValidPoolIdx(poolIdx)) return 'eventUnknown'

        const poolCode = this.getPool(log.address, base, quote, poolIdx)
        if (!poolCode) return 'eventUnknown'

        if (!isValidProtocolCmd(protocolCmd)) return 'eventUnknown'

        // Unsure yet what happens with liquidity so can find out when event is seen
        if (protocolCmd === protocolCmds.HARVEST_LP) {
          this.updatePool(poolCode.pool)
          this.log(
            'warning',
            `HARVEST LP encountered ${baseFlow}, ${quoteFlow}, tx_hash: ${log.transactionHash}`,
          )
          return 'eventKnown'
        }

        // Update reserves for the given pool
        poolCode.pool.addReserves(baseFlow, quoteFlow)

        return 'eventIgnore'
      }
      case 'CrocSwap': {
        const { base, quote, poolIdx, baseFlow, quoteFlow } = args
        const poolIdxNum = Number(poolIdx)

        if (!isValidPoolIdx(poolIdxNum)) return 'eventUnknown'

        const poolCode = this.getPool(log.address, base, quote, poolIdxNum)

        // TODO: consider adding the pool if the tokens are known
        if (!poolCode) return 'eventUnknown'

        if (log.removed) {
          this.updatePool(poolCode.pool)
          return 'eventRemoved'
        }

        // Update reserves for the given pool
        poolCode.pool.addReserves(baseFlow, quoteFlow)

        return 'eventKnown'
      }
      default:
        return 'eventUnknown'
    }
  }

  private log(logMessageLevel: LogsMessageLevel, msg: string, err?: unknown) {
    if (this.logging)
      Logger.msg(this.multiCallAggregator.chainId, msg, logMessageLevel, err)
  }

  computeUniqueId(
    address: Address,
    _base: Address,
    _quote: Address,
    poolIdx: PoolIdx,
  ) {
    const wbera = WNATIVE_ADDRESS[this.multiCallAggregator.chainId]
    const base = _base === zeroAddress ? wbera : _base
    const quote = _quote === zeroAddress ? wbera : _quote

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
      PoolIdxList.map((poolIdx) => [factory.crocSwapDex, poolIdx] as const),
    )

    return factoryPoolIdxPairCombinations
      .map(([crocSwapDex, poolIdx]) =>
        this.getPool(
          crocSwapDex,
          baseToken.address,
          quoteToken.address,
          poolIdx,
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

  private async updatePools(): Promise<void> {
    await Promise.all(
      [...this.poolMap.values()].map(async ({ pool }) => this.updatePool(pool)),
    )
  }

  private async updatePool(pool: BexCrocSwapRPool): Promise<void> {
    const factory = this.getFactory(pool.address)
    invariant(factory, 'Factory must always be found')

    const [err, poolData] = await this.queryPoolDataOnChain(factory, {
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

    if (!poolData) {
      return this.log(
        'warning',
        `Pool not found-${pool.uniqueID()} on update`,
        undefined,
      )
    }

    pool.updateReserves(poolData.baseReserve, poolData.quoteReserve)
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

  private getFactory(crocSwapDex: Address): FactoryBex | undefined {
    return this.factories.find(
      (factory) =>
        factory.crocSwapDex.toLowerCase() === crocSwapDex.toLowerCase(),
    )
  }

  private getPool(
    address: Address,
    base: Address,
    quote: Address,
    poolIdx: PoolIdx,
  ): BexCrocSwapPoolCode | undefined {
    const poolId = this.computeUniqueId(address, base, quote, poolIdx)
    return this.poolMap.get(poolId)
  }

  private async queryPoolMetadata(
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

    if (err) return safeError(err)

    const poolMetadata = res.data.pools.flatMap((data) => {
      if (!isValidPoolIdx(data.poolIdx)) {
        this.log('warning', `BEX: Invalid poolIdx-${data.poolIdx}`)
        return []
      }
      return [
        {
          ...data,
          poolIdx: data.poolIdx,
          address: factory.crocSwapDex,
        },
      ]
    })

    return safeResult(poolMetadata)
  }

  // DEPRECATED: Leverages existing bex indexer, which has shown to be unreliable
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
      poolDataIndexerResponseSchema,
      `${factory.indexerUrl}?${searchParams}`,
    )
    if (err) return safeError(err)

    return safeResult({
      baseReserve: BigInt(res.data.baseTvl),
      quoteReserve: BigInt(res.data.quoteTvl),
    })
  }

  private async queryPoolDataOnChain(
    factory: FactoryBex,
    poolMetadata: PoolMetadata,
  ): SafePromise<PoolData | undefined> {
    const [err, res] = await safeReliableTry(async () =>
      this.multiCallAggregator.callContractSameBlock(
        factory.crocQuery,
        CROC_QUERY_ABI,
        [
          [
            'queryLiquidity',
            [
              poolMetadata.base,
              poolMetadata.quote,
              BigInt(poolMetadata.poolIdx),
            ],
          ],
          [
            'queryPrice',
            [
              poolMetadata.base,
              poolMetadata.quote,
              BigInt(poolMetadata.poolIdx),
            ],
          ],
        ],
      ),
    )

    if (err) return safeError(err)

    const [liquidity, price] = res.returnValues as [bigint, bigint]

    // Pool not found
    if (liquidity === 0n || price === 0n) {
      this.log('info', `Pool not found-${poolMetadata}`)
      return safeResult(undefined)
    }

    // Check if it has valid poolIdx
    if (!isValidPoolIdx(poolMetadata.poolIdx))
      return safeError(new Error('Invalid poolIdx'))

    const baseReserve = CrocSwapMath.baseReserves(liquidity, price)
    const quoteReserve = CrocSwapMath.quoteReserves(liquidity, price)

    return safeResult({
      baseReserve,
      quoteReserve,
    })
  }

  get isStarted() {
    return this.started
  }
}
