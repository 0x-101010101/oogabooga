import {
  AddressMap,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { containsToken, ObricPoolCode, type Token } from '@oogabooga/graph'
import {
  ObricRPool,
  type ObricState,
  type RToken,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { ObricEvents } from './ObricEvents'
import { OBRIC_POOL_ABI } from './ObricPool.abi'
import { OBRIC_REGISTRY_ABI } from './ObricRegistry.abi'

export type FactoryObric = {
  registry: Address
}

export type ObricMetadata = {
  token0: RToken
  token1: RToken
  pool: Address
}

export type ObricPoolState = {
  latestSnapshotBlock: number
  poolCode: ObricPoolCode
}

export class ObricExtractor {
  readonly client: PublicClient
  readonly factory: FactoryObric
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  private readonly memoryProfiler = new MemoryProfiler('ObricExtractor')

  // Key is the pool address
  pools = new AddressMap<ObricPoolState>()
  started = false

  constructor(
    client: PublicClient,
    factory: FactoryObric,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter(ObricEvents, (logs) => {
      if (!logs) {
        logger.warning('ObricExt: Log collecting failed. Pools refetching')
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
        `ObricExt: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private async updatePools() {
    const [err, updatedPools] = await this.fetchPoolStateOnChain(
      this.pools
        .values()
        .map(({ poolCode: { pool } }) => ({
          pool: pool.address,
          token0: pool.token0,
          token1: pool.token1,
        }))
        .toArray(),
    )
    if (err) {
      logger.error('ObricExt: Failed to fetch pool state for updatePools', {
        err,
      })
      return
    }

    for (const updatedPool of updatedPools) {
      this.pools.set(updatedPool.poolCode.pool.address, updatedPool)
    }
    logger.info(`ObricExt: Updated pools ${updatedPools.length}`)
  }

  private async updatePool(pool: ObricPoolState) {
    const [err, updatedPools] = await this.fetchPoolStateOnChain([
      {
        pool: pool.poolCode.pool.address,
        token0: pool.poolCode.pool.token0,
        token1: pool.poolCode.pool.token1,
      },
    ])
    if (err) {
      logger.error('ObricExt: Failed to fetch pool state for updatePools', {
        err,
      })
      return
    }

    const updatedPool = updatedPools[0]

    if (!updatedPool) {
      logger.error('ObricExt: Failed to fetch pool state for updatePool', {
        err,
      })
      return
    }

    this.pools.set(updatedPool.poolCode.pool.address, updatedPool)

    logger.info(`ObricExt: Updated pool ${updatedPool.poolCode.pool.address}`)
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('ObricExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: ObricEvents,
      data: log.data,
      topics: log.topics,
    })

    const pool = this.pools.get(log.address)
    if (!pool) {
      this.addPoolFromLog(log.address, Number(log.blockNumber), args)
      return 'eventKnown'
    }

    if (log.removed) {
      this.updatePool(pool)
      return 'eventRemoved'
    }

    switch (eventName) {
      case 'StateEvent': {
        if (log.blockNumber <= pool.latestSnapshotBlock) {
          return 'eventIgnore'
        }

        pool.poolCode.pool.updateState(args)
        return 'eventKnown'
      }
    }
  }

  private async addPoolFromLog(
    address: Address,
    blockNumber: number,
    state: ObricState,
  ) {
    const [err, pools] = await this.fetchPoolsMetadataOnChain()
    if (err) {
      logger.error('ObricExt: Failed to fetch pools metadata', { err })
      return false
    }

    const pool = pools.find((p) => isAddressEqual(p.pool, address))
    if (!pool) {
      logger.error('ObricExt: invalid pool', { address })
      return false
    }

    this.pools.set(address, {
      latestSnapshotBlock: Number(blockNumber),
      poolCode: new ObricPoolCode(
        new ObricRPool({
          address: pool.pool,
          token0: pool.token0,
          token1: pool.token1,
          reserve0: state.reserveX,
          reserve1: state.reserveY,
          xK: state.currentXK,
          k: state.K,
          feeMillionth: Number(state.feeMillionth),
          multMaxAge: Number(state.multMaxAge),
          multUpdateTime: Number(state.multUpdateTime),
          isLocked: state.isLocked ? 1 : 0,
        }),
      ),
    } satisfies ObricPoolState)
    logger.info(
      `ObricExt: Added pool from event ${address} ${pool.token0.symbol} ${pool.token1.symbol}`,
    )
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const [err] = await this.addMarketsFromFactory()
    if (err) {
      throw err
    }

    this.started = true

    logger.info(
      `ObricExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.pools.size} pools`,
    )
  }

  private async addMarketsFromFactory() {
    const [err, metadata] = await this.fetchPoolsMetadataOnChain()
    if (err) {
      return safeError(err)
    }

    const [errMarket, poolState] = await this.fetchPoolStateOnChain(metadata)
    if (errMarket) {
      return safeError(errMarket)
    }

    for (const pool of poolState) {
      this.pools.set(pool.poolCode.pool.address, pool)
    }

    return safeResult(undefined)
  }

  private async fetchPoolStateOnChain(
    metadata: ObricMetadata[],
  ): SafePromise<ObricPoolState[]> {
    // Fetch Market pools
    const [errBlock, blockNumber] = await safeReliableTry(async () =>
      this.client.getBlockNumber(),
    )

    if (errBlock) {
      logger.error(`ObricExt: Failed to fetch block number`, errBlock)
      return safeError(errBlock)
    }

    const [err, poolData] = await safeReliableTry(() =>
      this.client.multicall({
        allowFailure: false,
        blockNumber,
        contracts: metadata.map(
          ({ pool }) =>
            ({
              abi: OBRIC_POOL_ABI,
              functionName: 'getState',
              address: pool,
            }) as const,
        ),
      }),
    )

    if (err) {
      logger.error(`ObricExt: Failed to fetch market metadata`, err)
      return safeError(err)
    }

    const poolState = _.zip(metadata, poolData).map(
      ([
        { token0, token1, pool },
        {
          reserveX,
          reserveY,
          currentXK,
          K,
          feeMillionth,
          multMaxAge,
          multUpdateTime,
          isLocked,
        },
      ]) => {
        return {
          latestSnapshotBlock: Number(blockNumber),
          poolCode: new ObricPoolCode(
            new ObricRPool({
              address: pool,
              token0,
              token1,
              reserve0: reserveX,
              reserve1: reserveY,
              xK: currentXK,
              k: K,
              feeMillionth: Number(feeMillionth),
              multMaxAge: Number(multMaxAge),
              multUpdateTime: Number(multUpdateTime),
              isLocked: isLocked ? 1 : 0,
            }),
          ),
        } satisfies ObricPoolState
      },
    )

    return safeResult(poolState)
  }

  private async fetchPoolsMetadataOnChain(): SafePromise<ObricMetadata[]> {
    const [err, metadata] = await safeReliableTry(async () =>
      this.client.readContract({
        abi: OBRIC_REGISTRY_ABI,
        address: this.factory.registry,
        functionName: 'getPools',
      }),
    )
    if (err) {
      logger.error(`ObricExt: Failed to fetch market metadata`, err)
      return safeError(err)
    }

    const pools = await Promise.all(
      metadata.map(async ({ pool, xToken, yToken }) => {
        const token0 = await this.tokenManager.findToken(xToken)
        const token1 = await this.tokenManager.findToken(yToken)
        if (!token0 || !token1) {
          logger.error(`ObricExt: Failed to fetch market metadata`, err)
          return
        }

        return {
          token0: token0.toRToken,
          token1: token1.toRToken,
          pool,
        }
      }),
    ).then((pools) => pools.filter((p) => p !== undefined))

    return safeResult(pools)
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: ObricPoolCode[]
    fetching: Promise<ObricPoolCode>[]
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

  getCurrentPoolCodes(): ObricPoolCode[] {
    return this.pools
      .values()
      .map((p) => p.poolCode)
      .toArray()
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    const poolCount = this.pools.size
    const lockedPools = this.pools
      .values()
      .toArray()
      .filter((p) => p.poolCode.pool.isLocked).length

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      lockedPools,
    })
  }

  getDetailedMemoryAnalysis() {
    const pools = this.pools.values().toArray()

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.pools.size,
      this.started
        ? {
            active: pools.filter((p) => !p.poolCode.pool.isLocked).length,
            locked: pools.filter((p) => p.poolCode.pool.isLocked).length,
          }
        : { loading: pools.length, active: 0, locked: 0 },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
