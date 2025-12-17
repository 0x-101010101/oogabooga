import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Token } from '@oogabooga/graph/currency'
import type { ChainLiquidityProviders } from '@oogabooga/graph/router'
import { MarginalPoolCode } from '@oogabooga/graph/router'
import type { RToken } from '@oogabooga/graph/tines'
import { MarginalRPool } from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  getAddress,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../Bex'
import type { LogFilter2 } from '../LogFilter2'
import { MemoryProfiler } from '../MemoryProfiler'
import { MultiCallAggregator } from '../MulticallAggregator'
import { PermanentCache } from '../PermanentCache'
import { TokenManager } from '../TokenManager'
import { MarginalEventAbi } from './MarginalEvent.abi'
import { MARGINAL_POOL_ABI } from './MarginalPool.abi'

export const MarginalSupportedChainIds = [ChainId.BERACHAIN] as const

export type MarginalSupportedChainIds =
  (typeof MarginalSupportedChainIds)[number]

export type FactoryMarginal = {
  factory: Address
  subgraphUrl: string
  provider: ChainLiquidityProviders<MarginalSupportedChainIds>
}

type PoolMetadata = {
  token0: Address
  token1: Address
  address: Address
}

type PoolData = {
  liquidity: bigint
  sqrtPriceX96: bigint
  blockNumber: number
}

const poolMetadataResponseSchema = z.object({
  data: z.object({
    pools: z.array(
      z.object({
        id: zAddress,
        token0: z.object({ id: zAddress }),
        token1: z.object({ id: zAddress }),
      }),
    ),
  }),
})

enum PoolStatus {
  NoPool = 'NoPool',
  IgnorePool = 'IgnorePool',
  AddingPool = 'AddingPool',
  ValidPool = 'ValidPool',
  UpdatingPool = 'UpdatingPool',
}

type PoolTracker =
  | { status: PoolStatus.NoPool }
  | { status: PoolStatus.IgnorePool }
  | {
      status: PoolStatus.AddingPool
      liquidity: bigint
      sqrtPriceX96: bigint
      latestBlock: number
    }
  | {
      poolCode: MarginalPoolCode
      latestBlock: number
      status: PoolStatus.UpdatingPool | PoolStatus.ValidPool
    }

type ValidOrUpdatingPoolTracker = Extract<
  PoolTracker,
  { status: PoolStatus.UpdatingPool | PoolStatus.ValidPool }
>

function readyForRouting(
  poolTracker?: PoolTracker,
): poolTracker is ValidOrUpdatingPoolTracker {
  return (
    poolTracker?.status === PoolStatus.ValidPool ||
    poolTracker?.status === PoolStatus.UpdatingPool
  )
}

export class MarginalExtractor {
  readonly factory: FactoryMarginal
  readonly poolMap: Map<string, PoolTracker> = new Map()
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  readonly poolPermanentCache: PermanentCache<PoolMetadata>
  private readonly memoryProfiler = new MemoryProfiler('MarginalExtractor')

  started = false

  constructor(
    client: PublicClient,
    factory: FactoryMarginal,
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.factory = factory
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `marginal-${this.multiCallAggregator.chainId}`,
    )
    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `marginalTokens-${this.multiCallAggregator.chainId}`,
      )
    this.logFilter = logFilter

    logFilter.addFilter(MarginalEventAbi, (logs) => {
      if (!logs) {
        logger.warning('Marginal: Log collecting failed. Pools refetching')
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

      logger.extractorInfo(
        `Marginal: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private handleStateChangeEvent(
    poolTracker: PoolTracker | undefined,
    pool: Address,
    liquidity: bigint,
    sqrtPriceX96: bigint,
    blockNumber: number,
  ) {
    if (!poolTracker || poolTracker.status === PoolStatus.NoPool) {
      this.addPoolByLog(pool, liquidity, sqrtPriceX96, blockNumber)
      return 'eventUnknown'
    }
    if (poolTracker.status === PoolStatus.IgnorePool) {
      return 'eventIgnore'
    }

    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.liquidity = liquidity
      poolTracker.sqrtPriceX96 = sqrtPriceX96
      poolTracker.latestBlock = blockNumber
    } else {
      this.updatePool(poolTracker, liquidity, sqrtPriceX96, blockNumber)
    }
    return 'eventKnown'
  }

  private handleStateChangeEventDelta(
    poolTracker: PoolTracker | undefined,
    pool: Address,
    liquidity: bigint,
    blockNumber: number,
    op: 'sub' | 'add',
  ) {
    if (!poolTracker || poolTracker.status === PoolStatus.NoPool) {
      this.addPool(pool)
      return 'eventUnknown'
    }

    if (poolTracker.status === PoolStatus.IgnorePool) {
      return 'eventIgnore'
    }
    if (
      poolTracker.status === PoolStatus.UpdatingPool ||
      poolTracker.status === PoolStatus.ValidPool
    ) {
      this.updatePool(
        poolTracker,
        op === 'sub'
          ? poolTracker.poolCode.pool.liquidity - liquidity
          : poolTracker.poolCode.pool.liquidity + liquidity,
        poolTracker.poolCode.pool.sqrtPriceX96,
        blockNumber,
      )

      return 'eventKnown'
    }

    return 'eventKnown'
  }

  processLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: MarginalEventAbi,
      data: log.data,
      topics: log.topics,
    })
    if (log.blockNumber === null) {
      logger.warning('Marginal: Log blockNumber is null', { log })
      return 'eventUnknown'
    }

    const poolTracker = this.getPoolTracker(this.computeUniqueId(log.address))
    const blockNumber = Number(log.blockNumber)

    if (poolTracker && log.removed) {
      this.fetchLatestPool(poolTracker)
      return 'eventRemoved'
    }

    switch (eventName) {
      case 'Open':
      case 'Settle':
      case 'Liquidate': {
        return this.handleStateChangeEvent(
          poolTracker,
          log.address,
          args.liquidityAfter,
          args.sqrtPriceX96After,
          blockNumber,
        )
      }
      case 'Swap': {
        return this.handleStateChangeEvent(
          poolTracker,
          log.address,
          args.liquidity,
          args.sqrtPriceX96,
          blockNumber,
        )
      }
      case 'Mint': {
        return this.handleStateChangeEventDelta(
          poolTracker,
          log.address,
          args.liquidityDelta,
          blockNumber,
          'add',
        )
      }
      case 'Burn': {
        return this.handleStateChangeEventDelta(
          poolTracker,
          log.address,
          args.liquidityDelta,
          blockNumber,
          'sub',
        )
      }
      default:
        return 'eventUnknown'
    }
  }

  private async addPool(pool: Address, token0?: Token, token1?: Token) {
    let poolTracker = this.getPoolTracker(pool)

    if (
      poolTracker &&
      ![PoolStatus.NoPool, PoolStatus.IgnorePool].includes(poolTracker.status)
    ) {
      return
    }

    const poolAddress = this.computeUniqueId(pool)
    this.poolMap.set(poolAddress, {
      status: PoolStatus.AddingPool,
      liquidity: 0n,
      sqrtPriceX96: 0n,
      latestBlock: 0,
    })

    let knownToken0 = null
    let knownToken1 = null

    if (token0 && token1) {
      knownToken0 = token0
      knownToken1 = token1
    } else {
      const [poolToken0, poolToken1] = await Promise.all([
        this.multiCallAggregator.call(poolAddress, MARGINAL_POOL_ABI, 'token0'),
        this.multiCallAggregator.call(poolAddress, MARGINAL_POOL_ABI, 'token1'),
      ])

      const [foundToken0, foundToken1] = await Promise.all([
        this.tokenManager.findToken(poolToken0.returnValue as Address),
        this.tokenManager.findToken(poolToken1.returnValue as Address),
      ])

      knownToken0 = foundToken0
      knownToken1 = foundToken1
    }

    if (!knownToken0 || !knownToken1) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    const [err, poolData] = await this.queryPoolDataOnChain({
      address: poolAddress,
      token0: knownToken0.address,
      token1: knownToken1.address,
    })

    // Fail-silent - log error and continue. Can try again on next iteration
    if (err) {
      return logger.error(`Error updating pool data-${poolAddress}`, err)
    }

    if (!poolData) {
      return logger.warning(
        `Pool not found-${poolAddress} on update`,
        undefined,
      )
    }

    poolTracker = this.getPoolTracker(pool)

    if (poolTracker?.status !== PoolStatus.AddingPool) return

    this.poolMap.set(poolAddress, {
      status: PoolStatus.ValidPool,
      latestBlock: poolData.blockNumber,
      poolCode: new MarginalPoolCode(
        new MarginalRPool({
          address: poolAddress,
          token0: knownToken0.toRToken,
          token1: knownToken1.toRToken,
          liquidity: poolTracker.liquidity
            ? poolTracker.liquidity
            : poolData.liquidity,
          sqrtPriceX96: poolTracker.sqrtPriceX96
            ? poolTracker.sqrtPriceX96
            : poolData.sqrtPriceX96,
        }),
      ),
    })
    this.poolPermanentCache.add({
      address: pool,
      token0: knownToken0.address,
      token1: knownToken1.address,
    })
    logger.extractorInfo(
      `Marginal: Pool added-${pool} ${knownToken0.symbol}-${knownToken1.symbol}`,
    )
  }

  private async addPoolByLog(
    pool: Address,
    liquidity: bigint,
    sqrtPriceX96: bigint,
    blockNumber: number,
  ) {
    let poolTracker = this.getPoolTracker(pool)
    const poolAddress = this.computeUniqueId(pool)

    if (poolTracker?.status === PoolStatus.AddingPool) return

    const [errFactory, factory] = await safeReliableTry(() =>
      this.multiCallAggregator.call(pool, MARGINAL_POOL_ABI, 'factory'),
    )
    if (errFactory) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.NoPool,
      })
      return
    }
    const factoryAddress = factory.returnValue as Address

    if (factoryAddress.toLowerCase() !== this.factory.factory.toLowerCase()) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    this.poolMap.set(poolAddress, {
      status: PoolStatus.AddingPool,
      liquidity,
      sqrtPriceX96,
      latestBlock: blockNumber,
    })

    const [poolToken0, poolToken1] = await Promise.all([
      this.multiCallAggregator.call(poolAddress, MARGINAL_POOL_ABI, 'token0'),
      this.multiCallAggregator.call(poolAddress, MARGINAL_POOL_ABI, 'token1'),
    ])

    const token0 = await this.tokenManager.findToken(
      poolToken0.returnValue as Address,
    )
    const token1 = await this.tokenManager.findToken(
      poolToken1.returnValue as Address,
    )

    if (!token0 || !token1) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    poolTracker = this.getPoolTracker(pool) // fetch pool tracker again in case some events have been processed in the meantime

    if (!poolTracker || poolTracker.status !== PoolStatus.AddingPool) return

    const poolInstance = new MarginalRPool({
      address: pool,
      token0: token0.toRToken,
      token1: token1.toRToken,
      liquidity: poolTracker.liquidity,
      sqrtPriceX96: poolTracker.sqrtPriceX96,
    })

    this.poolMap.set(poolAddress, {
      status: PoolStatus.ValidPool,
      poolCode: new MarginalPoolCode(poolInstance),
      latestBlock: blockNumber,
    })

    this.poolPermanentCache.add({
      address: pool,
      token0: token0.address,
      token1: token1.address,
    })

    logger.extractorInfo(
      `Marginal: Pool added by log-${pool} ${token0.symbol}-${token1.symbol}`,
    )
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    // Add cached pools to watching
    const cachedPools: Set<string> = new Set()
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const promises = cachedRecords.map(async (r) => {
      const token0 = this.tokenManager.getKnownToken(r.token0)
      const token1 = this.tokenManager.getKnownToken(r.token1)
      if (token0 && token1 && r.address) {
        if (cachedPools.has(r.address.toLowerCase())) return
        cachedPools.add(r.address.toLowerCase())
        try {
          await this.addPool(r.address.toLowerCase() as Address, token0, token1)
        } catch (e) {
          logger.extractorError(
            `Marginal pool ${r.address} reading from cache failed`,
            e,
          )
          return
        }
      }
    })

    logger.extractorInfo(
      `Marginal: ${cachedPools.size} pools were taken from cache`,
    )
    await Promise.allSettled(promises)
    logger.extractorInfo(
      `Marginal: MarginalExtractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.poolMap.size} pools)`,
    )
    this.started = true
  }

  private updatePool(
    poolTracker: ValidOrUpdatingPoolTracker,
    liquidity: bigint,
    sqrtPriceX96: bigint,
    blockNumber: number,
  ) {
    if (Number(blockNumber) <= poolTracker.latestBlock) {
      logger.extractorInfo(
        `Pool data is outdated-${poolTracker.poolCode.pool.uniqueID()}`,
        undefined,
      )
      return
    }

    poolTracker.poolCode.pool.updateState(liquidity, sqrtPriceX96)
    poolTracker.latestBlock = Number(blockNumber)
  }

  private async fetchLatestPools() {
    await Promise.all(
      Array.from(this.poolMap.values()).map(async (pool) =>
        this.fetchLatestPool(pool),
      ),
    )
  }

  private async fetchLatestPool(poolTracker: PoolTracker): Promise<void> {
    if (poolTracker.status !== PoolStatus.ValidPool) return

    poolTracker.status = PoolStatus.UpdatingPool

    const [err, poolData] = await this.queryPoolDataOnChain({
      address: poolTracker.poolCode.pool.address,
      token0: getAddress(poolTracker.poolCode.pool.token0.address),
      token1: getAddress(poolTracker.poolCode.pool.token1.address),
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

    if (poolTracker.status !== PoolStatus.UpdatingPool) return

    this.updatePool(
      poolTracker,
      poolData.liquidity,
      poolData.sqrtPriceX96,
      poolData.blockNumber,
    )
    poolTracker.status = PoolStatus.ValidPool
  }

  computeUniqueId(address: Address) {
    return address.toLowerCase() as Address
  }

  private async getFetchingPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): Promise<MarginalPoolCode[]> {
    const [err, poolsMetadata] = await this.queryPoolsMetadata()

    if (err) throw err

    const eligiblePoolsMetadata = tokenPairs
      .map(([token0, token1]) => {
        ;[token0, token1] = token0.sortsBefore(token1)
          ? [token0, token1]
          : [token1, token0]

        return [
          poolsMetadata.find(
            (pm) =>
              pm.token0.toLowerCase() === token0.address.toLowerCase() &&
              pm.token1.toLowerCase() === token1.address.toLowerCase(),
          ),
          token0,
          token1,
        ] as const
      })
      .filter(
        (
          item: readonly [PoolMetadata | undefined, Token, Token],
        ): item is [PoolMetadata, Token, Token] => {
          if (!item[0]) return false

          const poolTracker = this.getPoolTracker(item[0].address)
          return !poolTracker || poolTracker.status === PoolStatus.NoPool // only fetch pools if they either have not entry or if they have a NoPool record
        },
      )

    eligiblePoolsMetadata.forEach(([pm]) => {
      this.poolMap.set(this.computeUniqueId(pm.address), {
        status: PoolStatus.AddingPool,
        liquidity: 0n,
        sqrtPriceX96: 0n,
        latestBlock: 0,
      })
    })

    const poolsWithData = await Promise.all(
      eligiblePoolsMetadata.map(async ([poolMetadata, token0, token1]) => {
        const [err, poolData] = await this.queryPoolDataOnChain(poolMetadata!)
        if (err || !poolData) {
          this.poolMap.set(this.computeUniqueId(poolMetadata.address), {
            status: PoolStatus.NoPool,
          })
          return null
        }

        return [poolMetadata, token0, token1, poolData] satisfies [
          PoolMetadata,
          Token,
          Token,
          PoolData,
        ]
      }),
    )

    const poolTrackers = poolsWithData
      .filter((pwd) => !!pwd)
      .map((poolWithData) => {
        const [poolMetadata, token0, token1, poolData] = poolWithData
        const existingPoolTracker = this.getPoolTracker(poolMetadata.address)
        if (existingPoolTracker?.status !== PoolStatus.AddingPool) {
          return undefined
        }

        const pool = new MarginalRPool({
          address: poolMetadata.address,
          token0: token0.toRToken,
          token1: token1.toRToken,
          liquidity: existingPoolTracker.liquidity
            ? existingPoolTracker.liquidity
            : poolData.liquidity,
          sqrtPriceX96: existingPoolTracker.sqrtPriceX96
            ? existingPoolTracker.sqrtPriceX96
            : poolData.sqrtPriceX96,
        })

        const poolTracker: ValidOrUpdatingPoolTracker = {
          poolCode: new MarginalPoolCode(pool),
          latestBlock: poolData.blockNumber,
          status: PoolStatus.ValidPool,
        }

        this.poolMap.set(this.computeUniqueId(pool.address), poolTracker)
        this.poolPermanentCache.add({
          address: pool.address,
          token0: token0.address,
          token1: token1.address,
        })
        logger.extractorInfo(
          `Marginal: Pool added-${pool.address} ${token0.symbol}-${token1.symbol}`,
        )

        return poolTracker
      })
      .filter((pt) => !!pt)

    return poolTrackers.map(({ poolCode }) => poolCode)
  }

  private getPrefetchedPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): MarginalPoolCode[] {
    let prefetched: MarginalPoolCode[] = []

    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]
      const pools = Array.from(this.poolMap.values())
        .filter(readyForRouting)
        .filter(({ poolCode }) => {
          return (
            poolCode.pool.token0.address.toLowerCase() ===
              token0.address.toLowerCase() &&
            poolCode.pool.token1.address.toLowerCase() ===
              token1.address.toLowerCase()
          )
        })
        .map(({ poolCode }) => poolCode)

      prefetched = prefetched.concat(pools)
    }

    return prefetched
  }

  // Assumes the tokens are unique
  getPoolsForTokens(tokens: Token[]): {
    prefetched: MarginalPoolCode[]
    fetching: Promise<MarginalPoolCode[]>
  } {
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: MarginalPoolCode[]
    fetching: Promise<MarginalPoolCode[]>
  } {
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) ?? 0
      tokenMap.set(token as Token, num + 1)
    }

    Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .forEach(({ poolCode }) => {
        add(poolCode.pool.token1)
        add(poolCode.pool.token0)
      })
  }

  getCurrentPoolCodes(): MarginalPoolCode[] {
    return Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .map((poolTracker) => poolTracker.poolCode)
  }

  private async queryPoolsMetadata(): SafePromise<PoolMetadata[]> {
    const pools: PoolMetadata[] = []
    let curr = 0

    // Iterate over many pages
    while (true) {
      const [err, res] = await reliableFetchJson(
        poolMetadataResponseSchema,
        new Request(this.factory.subgraphUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: `{
              pools(first: 1000, skip: ${curr}) {
                id,
                token0 { id }
                token1 { id }
              }
            }`,
          }),
        }),
      )

      if (err) return safeError(err)
      pools.push(
        ...res.data.pools.map(({ id, token0, token1 }) => ({
          address: id,
          token0: token0.id,
          token1: token1.id,
        })),
      )

      if (res.data.pools.length < 1000) {
        break
      } else {
        curr += 1000
      }
    }

    return safeResult(pools)
  }

  private getPoolTracker(address: Address): PoolTracker | undefined {
    const poolId = this.computeUniqueId(address)
    return this.poolMap.get(poolId)
  }

  private async queryPoolDataOnChain(
    poolMetadata: PoolMetadata,
  ): SafePromise<PoolData | undefined> {
    const [err, res] = await safeReliableTry(() =>
      this.multiCallAggregator.call(
        poolMetadata.address,
        MARGINAL_POOL_ABI,
        'state',
      ),
    )

    if (err) return safeError(err)

    const [sqrtPriceX96, , liquidity, , , , , initialized] =
      res.returnValue as [
        bigint,
        unknown,
        bigint,
        unknown,
        unknown,
        unknown,
        unknown,
        boolean,
      ]

    if (!initialized) {
      logger.warning(`Marginal: Pool not initialized-${poolMetadata.address}`)
      return safeResult(undefined)
    }

    // Pool not found
    if (liquidity === 0n || sqrtPriceX96 === 0n) {
      logger.extractorInfo(`Marginal: Pool not found-${poolMetadata}`)
      return safeResult(undefined)
    }

    return safeResult({
      liquidity,
      sqrtPriceX96,
      blockNumber: res.blockNumber,
    })
  }

  get isStarted() {
    return this.started
  }

  getMemoryUsage() {
    const poolCount = this.poolMap.size
    const validPools = Array.from(this.poolMap.values()).filter(
      readyForRouting,
    ).length
    const addingPools = Array.from(this.poolMap.values()).filter(
      (p) => p.status === PoolStatus.AddingPool,
    ).length

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      validPools,
      addingPools,
      cacheSize: null,
    })
  }

  getDetailedMemoryAnalysis() {
    const pools = Array.from(this.poolMap.values())
    const poolsByStatus = {
      valid: pools.filter((p) => p.status === PoolStatus.ValidPool).length,
      updating: pools.filter((p) => p.status === PoolStatus.UpdatingPool)
        .length,
      adding: pools.filter((p) => p.status === PoolStatus.AddingPool).length,
      ignore: pools.filter((p) => p.status === PoolStatus.IgnorePool).length,
      noPool: pools.filter((p) => p.status === PoolStatus.NoPool).length,
    }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        cacheSize: null,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
