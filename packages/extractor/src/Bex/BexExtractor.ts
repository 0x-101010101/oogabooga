import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { z } from '@oogabooga/core/zod'
import {
  BexCrocSwapPoolCode,
  type Token,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import {
  BexCrocSwapRPool,
  isValidPoolIdx,
  type PoolIdx,
  PoolIdxList,
  type RToken,
} from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  decodeAbiParameters,
  decodeEventLog,
  getAddress,
  type Log,
  type PublicClient,
  zeroAddress,
} from 'viem'
import { Counter } from '../Counter'
import type { LogFilter2 } from '../LogFilter2'
import { MemoryProfiler } from '../MemoryProfiler'
import { MultiCallAggregator } from '../MulticallAggregator'
import { PermanentCache } from '../PermanentCache'
import { TokenManager } from '../TokenManager'
import { CrocSwapMath } from './BexMath'
import { BexCrocEventAbi, CrocWarmCmdInputAbiParameters } from './CrocEvent.abi'
import { CROC_QUERY_ABI } from './CrocQuery.abi'
import { isValidProtocolCmd, protocolCmds } from './constants'
import {
  type EventType,
  type FactoryBex,
  type PoolCacheRecord,
  type PoolData,
  type PoolMetadata,
  type PoolTracker,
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

  readonly poolMap: Map<string, PoolTracker> = new Map()

  readonly taskCounter: Counter
  readonly poolPermanentCache: PermanentCache<PoolCacheRecord>
  watchedPoolsCount = 0
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('Bex')

  constructor(
    client: PublicClient,
    readonly factories: FactoryBex[],
    cacheDir: string,
    readonly logFilter: LogFilter2,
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
    const poolTrackers: PoolTracker[] = poolsWithData.map(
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
        return {
          poolCode: new BexCrocSwapPoolCode(pool),
          latestBlock: poolData.blockNumber,
        }
      },
    )

    // Save all pool codes to local state
    poolTrackers.reduce(
      (poolMap, poolTracker) =>
        poolMap.set(
          this.computeUniqueId(
            poolTracker.poolCode.pool.address,
            poolTracker.poolCode.pool.token0.address as Address,
            poolTracker.poolCode.pool.token1.address as Address,
            poolTracker.poolCode.pool.poolIdx,
          ),
          poolTracker,
        ),
      this.poolMap,
    )

    this.watchedPoolsCount = this.poolMap.size
    logger.extractorInfo(
      `BexExtractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.watchedPoolsCount} pools)`,
    )
    this.started = true

    setInterval(() => this.updatePools(), 3 * 60 * 1000)

    // TODO: Move it back to constructor once concurrency is enabled
    this.logFilter.addFilter(BexCrocEventAbi, (logs?: Log[]) => {
      if (!logs) {
        logger.warning('Bex: Log collecting failed. Pools refetching')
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

      logger.info(
        `BEX: Block ${blockNumber} ${logs.length} logs (${eventInfo}), jobs: ${this.taskCounter.counter}`,
      )
    })
  }

  private processLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: BexCrocEventAbi,
      data: log.data,
      topics: log.topics,
    })
    if (log.blockNumber === null) {
      logger.warning('Bex: Log blockNumber is null', { log })
      return 'eventUnknown'
    }

    switch (eventName) {
      case 'CrocWarmCmd': {
        const { baseFlow, quoteFlow, input } = args
        const [protocolCmd, base, quote, _poolIdx] = decodeAbiParameters(
          CrocWarmCmdInputAbiParameters,
          input,
        )
        if (!isValidProtocolCmd(protocolCmd)) return 'eventUnknown'

        const poolIdx = Number(_poolIdx)
        if (!isValidPoolIdx(poolIdx)) return 'eventUnknown'

        const poolTracker = this.getPoolTracker(
          log.address,
          base,
          quote,
          poolIdx,
        )
        if (!poolTracker) return 'eventUnknown'

        if (log.removed) {
          this.updatePool(poolTracker)
          return 'eventRemoved'
        }

        // Unsure yet what happens with liquidity so can find out when event is seen
        if (protocolCmd === protocolCmds.HARVEST_LP) {
          this.updatePool(poolTracker)
          logger.warning(
            `HARVEST LP encountered ${baseFlow}, ${quoteFlow}, tx_hash: ${log.transactionHash}`,
          )
          return 'eventKnown'
        }

        this.addPoolReserves(
          poolTracker,
          baseFlow,
          quoteFlow,
          Number(log.blockNumber),
        )

        return 'eventKnown'
      }
      case 'CrocSwap': {
        const { base, quote, poolIdx, baseFlow, quoteFlow } = args
        const poolIdxNum = Number(poolIdx)

        if (!isValidPoolIdx(poolIdxNum)) return 'eventUnknown'

        const poolTracker = this.getPoolTracker(
          log.address,
          base,
          quote,
          poolIdxNum,
        )

        // TODO: consider adding the pool if the tokens are known
        if (!poolTracker) return 'eventUnknown'

        if (log.removed) {
          this.updatePool(poolTracker)
          return 'eventRemoved'
        }

        this.addPoolReserves(
          poolTracker,
          baseFlow,
          quoteFlow,
          Number(log.blockNumber),
        )

        return 'eventKnown'
      }
      default:
        return 'eventUnknown'
    }
  }

  private addPoolReserves(
    poolTracker: PoolTracker,
    baseFlow: bigint,
    quoteFlow: bigint,
    blockNumber: number,
  ) {
    // Don't apply change if block has already been seen
    if (blockNumber < poolTracker.latestBlock) {
      return
    }

    if (poolTracker.poolCode.pool.addReserves(baseFlow, quoteFlow)) {
      // Update reserves for the given pool
      poolTracker.latestBlock = Number(blockNumber) - 1
    } else {
      this.updatePool(poolTracker)
    }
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
      .map(
        ([crocSwapDex, poolIdx]) =>
          this.getPoolTracker(
            crocSwapDex,
            baseToken.address,
            quoteToken.address,
            poolIdx,
          )?.poolCode,
      )
      .filter((pool) => pool !== undefined)
  }

  // Assumes the tokens are unique
  getPoolsForTokens(tokens: Token[]): {
    prefetched: BexCrocSwapPoolCode[]
    fetching: Promise<BexCrocSwapPoolCode | undefined>[]
  } {
    // Cache tokens
    tokens.forEach((token) => {
      this.tokenManager.findToken(token.address)
    })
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
      [...this.poolMap.values()].map(async (bexPool) =>
        this.updatePool(bexPool),
      ),
    )
  }

  private async updatePool(poolTracker: PoolTracker): Promise<void> {
    const factory = this.getFactory(poolTracker.poolCode.pool.address)
    invariant(factory, 'Factory must always be found')

    const [err, poolData] = await this.queryPoolDataOnChain(factory, {
      address: poolTracker.poolCode.pool.address,
      base: getAddress(poolTracker.poolCode.pool.token0.address),
      quote: getAddress(poolTracker.poolCode.pool.token1.address),
      poolIdx: poolTracker.poolCode.pool.poolIdx,
    })

    // Fail-silent - log error and continue. Can try again on next iteration
    if (err) {
      return logger.error(
        `Error updating pool data-${poolTracker.poolCode.pool.uniqueID()}`,
        err,
      )
    }

    if (!poolData) {
      return logger.warning(
        `Pool not found-${poolTracker.poolCode.pool.uniqueID()} on update`,
        undefined,
      )
    }

    if (poolData.blockNumber <= poolTracker.latestBlock) {
      return logger.info(
        `Pool data is outdated-${poolTracker.poolCode.pool.uniqueID()}`,
        undefined,
      )
    }

    poolTracker.poolCode.pool.updateReserves(
      poolData.baseReserve,
      poolData.quoteReserve,
    )
    poolTracker.latestBlock = poolData.blockNumber
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: BexCrocSwapPoolCode[]
    fetching: Promise<BexCrocSwapPoolCode | undefined>[]
  } {
    // Cache tokens
    tokensA.forEach((token) => {
      this.tokenManager.findToken(token.address)
    })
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
    for (const bexPool of this.poolMap.values()) {
      add(bexPool.poolCode.pool.token0)
      add(bexPool.poolCode.pool.token1)
    }
  }

  getCurrentPoolCodes(): BexCrocSwapPoolCode[] {
    // TODO: add status checks
    return Array.from(this.poolMap.values()).map(
      (poolTracker) => poolTracker.poolCode,
    )
  }

  private getFactory(crocSwapDex: Address): FactoryBex | undefined {
    return this.factories.find(
      (factory) =>
        factory.crocSwapDex.toLowerCase() === crocSwapDex.toLowerCase(),
    )
  }

  private getPoolTracker(
    address: Address,
    base: Address,
    quote: Address,
    poolIdx: PoolIdx,
  ): PoolTracker | undefined {
    const poolId = this.computeUniqueId(address, base, quote, poolIdx)
    return this.poolMap.get(poolId)
  }

  private async queryPoolMetadata(
    factory: FactoryBex,
  ): SafePromise<PoolMetadata[]> {
    const pools: z.infer<typeof poolMetadataResponseSchema>['data']['pools'] =
      []
    let curr = 0

    // Iterate over many pages
    while (true) {
      const [err, res] = await reliableFetchJson(
        poolMetadataResponseSchema,
        new Request(factory.subgraphUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `{
              pools(first: 1000, skip: ${curr}) {
                base
                quote
                poolIdx
              }
            }`,
          }),
        }),
      )

      if (err) return safeError(err)
      pools.push(...res.data.pools)

      if (res.data.pools.length < 1000) {
        break
      } else {
        curr += 1000
      }
    }

    const poolMetadata = pools.flatMap((data) => {
      if (!isValidPoolIdx(data.poolIdx)) {
        logger.warning(`BEX: Invalid poolIdx-${data.poolIdx}`)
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

  private async queryPoolDataOnChain(
    factory: FactoryBex,
    poolMetadata: PoolMetadata,
  ): SafePromise<PoolData | undefined> {
    const [err, res] = await safeReliableTry(
      this.multiCallAggregator.callContractSameBlock.bind(
        this.multiCallAggregator,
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
      logger.info(`Pool not found-${poolMetadata}`)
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
      blockNumber: res.blockNumber,
    })
  }

  get isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      watchedPoolsCount: this.watchedPoolsCount,
      factoryCount: this.factories.length,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.poolMap.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        watchedPoolsCount: this.watchedPoolsCount,
        factoryCount: this.factories.length,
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
