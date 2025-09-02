import {
  AddressMap,
  combinePairs,
  combinePairsBetween,
  multicallWithBlock,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { Token } from '@oogabooga/graph/currency'
import { computeVelodromePoolAddress } from '@oogabooga/graph/pool'
import { VelodromePoolCode } from '@oogabooga/graph/router'
import {
  type Address,
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2 } from '..'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { PermanentCache } from '../PermanentCache'
import type { TokenManager } from '../TokenManager'
import { VelodromeFactoryAbi } from './abi/VelodromeFactory.abi'
import { VelodromeFactoryGlobalFeeAbi } from './abi/VelodromeFactoryGlobalFee.abi'
import { VelodromePoolAbi } from './abi/VelodromePool.abi'
import type {
  FactoryVelodrome,
  IsSuccess,
  PoolCacheRecord,
  VelodromeGlobalFee,
  VelodromePoolState,
  VelodromePoolTracker,
  VelodromePoolTrackerActive,
  VelodromePoolTrackerEmpty,
} from './types'
import { VelodromeEventsListenAbi } from './VelodromeEvents'

const FEE_DECIMALS = 10_000

export class VelodromeExtractor {
  readonly pools = new AddressMap<VelodromePoolTracker>([])
  readonly addressCache = new Map<string, Address>()
  readonly poolPermanentCache: PermanentCache<PoolCacheRecord>
  readonly globalFees = new Map<Address, VelodromeGlobalFee>()
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('Velodrome')

  constructor(
    readonly client: PublicClient,
    readonly factories: FactoryVelodrome[],
    readonly logFilter: LogFilter2,
    readonly tokenManager: TokenManager,
    cacheDir: string,
  ) {
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `velodromePools-${this.client.chain!.id}`,
    )

    logFilter.addFilter(VelodromeEventsListenAbi, (logs?: Log[]) => {
      if (!logs) {
        logger.warning('VelodromeExt: Log collecting failed. Pools refetching')
        return this.fetchAndUpdateAllPools()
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
        `VelodromeExt: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  /**
   * Update pools across all factories
   */
  async fetchAndUpdateAllPools() {
    const poolsByFactory = _.group(
      this.pools
        .values()
        .filter((x) => x.status === 'ACTIVE')
        .toArray(),
      (x) => x.factory.address,
    )

    for (const [factoryAddress, pools] of _.listify(
      poolsByFactory,
      // pools will always exist
      (k, v) => [k, v!] as const,
    )) {
      const factory = this.factories.find((f) =>
        isAddressEqual(f.address, factoryAddress),
      )
      // This should always exist
      if (!factory) continue

      const poolTrackers = await this.getPools(
        factory,
        pools.map((pool) => pool.address),
      )

      for (const poolTracker of poolTrackers)
        this.upsertPoolTracker(poolTracker)
    }
  }

  async fetchAndUpdatePool(
    pool: VelodromePoolTrackerActive | VelodromePoolTrackerEmpty,
  ) {
    const [poolTracker] = await this.getPools(pool.factory, [pool.address])
    this.upsertPoolTracker(poolTracker)
  }

  async getOrUpdateGlobalFee(
    factory: FactoryVelodrome,
  ): Promise<VelodromeGlobalFee> {
    if (factory.feeType !== 'global')
      throw new Error('Not a global fees factory')

    const globalFees = this.globalFees.get(factory.address)

    if (globalFees) {
      return globalFees
    }

    const [stableFee, volatileFee] = await this.client.multicall({
      contracts: [
        {
          address: factory.address,
          abi: VelodromeFactoryGlobalFeeAbi,
          functionName: 'getFee',
          args: [true],
        },
        {
          address: factory.address,
          abi: VelodromeFactoryGlobalFeeAbi,
          functionName: 'getFee',
          args: [false],
        },
      ],
      allowFailure: false,
    })

    const globalFee = {
      stableFee: Number(stableFee) / FEE_DECIMALS,
      volatileFee: Number(volatileFee) / FEE_DECIMALS,
    }
    this.globalFees.set(factory.address, globalFee)

    return globalFee
  }

  private updatePoolState(
    address: Address,
    newPoolState: Partial<VelodromePoolState>,
    blockNumber: bigint,
  ): IsSuccess {
    const poolTracker = this.pools.get(address)
    if (!poolTracker) return false

    if (poolTracker.status !== 'ACTIVE') return false

    // If new pool is outdated. Same is ok
    if (blockNumber < poolTracker.blockNumber) return false

    this.pools.set(address, {
      ...poolTracker,
      state: { ...poolTracker.state, ...newPoolState },
    })
    return true
  }

  private upsertPoolTracker(newPoolTracker: VelodromePoolTracker): IsSuccess {
    switch (newPoolTracker.status) {
      case 'ACTIVE': {
        const currPoolTracker = this.pools.get(newPoolTracker.address)

        if (!currPoolTracker || currPoolTracker.status !== 'ACTIVE') {
          logger.info(
            `VelodromeExt: New pool added: ${newPoolTracker.address} ${newPoolTracker.state.token0.symbol} ${newPoolTracker.state.token1.symbol} ${newPoolTracker.state.isStable ? 'Stable' : 'Volatile'}`,
          )
          this.pools.set(newPoolTracker.address, newPoolTracker)
          this.poolPermanentCache.add({
            address: newPoolTracker.address,
            factory: newPoolTracker.factory.address,
          })
          return true
        }

        // If new pool is outdated. Same is ok
        if (newPoolTracker.blockNumber < currPoolTracker.blockNumber) {
          return false
        }

        this.pools.set(newPoolTracker.address, newPoolTracker)
        return true
      }
      case 'IGNORED':
      case 'EMPTY': {
        if (this.pools.has(newPoolTracker.address)) return false

        this.pools.set(newPoolTracker.address, newPoolTracker)
        return true
      }
    }
  }

  async addPoolByLog(poolAddress: Address) {
    const isPairs = await this.client.multicall({
      allowFailure: false,
      contracts: this.factories.map(
        ({ address: factory }) =>
          ({
            address: factory,
            abi: VelodromeFactoryAbi,
            functionName: 'isPair',
            args: [poolAddress],
          }) as const,
      ),
    })

    const factory = _.zip(this.factories, isPairs).find(
      ([, isPair]) => isPair,
    )?.[0]

    if (!factory) {
      this.upsertPoolTracker({ status: 'IGNORED', address: poolAddress })
      return
    }

    // Add tracking to the actual pool
    const [poolTracker] = await this.getPools(factory, [poolAddress])
    this.upsertPoolTracker(poolTracker)

    return 'eventKnown'
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('VelodromeExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: VelodromeEventsListenAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'SetCustomFee': {
        const factory = this.factories.find(({ address }) =>
          isAddressEqual(address, log.address),
        )
        // Coming from unknown factory
        if (!factory) return 'eventIgnore'

        const pool = this.pools.get(args.pair)
        // No need to search, just ignore
        if (!pool) return 'eventIgnore'
        if (pool.status === 'IGNORED') return 'eventIgnore'

        // TODO: handle empty pool
        if (pool.status === 'EMPTY') return 'eventIgnore'

        if (log.removed) {
          // Should be applied to specific vault
          this.fetchAndUpdatePool(pool)
          return 'eventRemoved'
        }

        this.updatePoolState(
          pool.address,
          { fee: Number(args.fee) / FEE_DECIMALS },
          log.blockNumber,
        )

        return 'eventKnown'
      }
      case 'Sync': {
        const pool = this.pools.get(log.address)
        if (!pool) {
          this.addPoolByLog(log.address)
          return 'eventKnown'
        }
        if (pool.status === 'IGNORED') return 'eventIgnore'

        if (log.removed) {
          // Should be applied to specific vault
          this.fetchAndUpdatePool(pool)
          return 'eventRemoved'
        }

        if (pool.status === 'EMPTY') {
          this.fetchAndUpdatePool(pool)
          return 'eventKnown'
        }

        // Update state
        this.updatePoolState(
          pool.address,
          {
            reserve0: args.reserve0,
            reserve1: args.reserve1,
          },
          log.blockNumber,
        )

        return 'eventKnown'
      }
    }
  }

  async start() {
    const startTime = performance.now()

    // Adding from cache
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const uniqueRecords = _.unique(
      cachedRecords,
      (r) => `${r.factory}${r.address}`,
    )
    const groupedFactoryRecords = _.group(uniqueRecords, (r) => r.factory)
    const factoryPoolTrackers = await Promise.all(
      _.listify(
        groupedFactoryRecords,
        (k, v) => [k, v?.map((x) => x.address) ?? []] as const,
      ).flatMap(async ([factoryAddr, pools]) => {
        if (pools.length === 0) return []

        const factory = this.factories.find((f) =>
          isAddressEqual(f.address, factoryAddr),
        )
        if (!factory) return []

        const poolTrackers = await this.getPools(factory, pools)

        for (const poolTracker of poolTrackers)
          this.upsertPoolTracker(poolTracker)

        return poolTrackers
      }),
    )

    logger.info(
      `VelodromeExt: ${factoryPoolTrackers.flat().filter((x) => x.status === 'ACTIVE').length} pools added from cache`,
    )

    logger.info(
      `VelodromeExt: is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  private async getPools(
    factory: FactoryVelodrome,
    pools: Address[],
  ): Promise<(VelodromePoolTrackerActive | VelodromePoolTrackerEmpty)[]> {
    // Handle case of failure
    const { blockNumber, results: poolMetadata } = await multicallWithBlock(
      this.client,
      {
        allowFailure: true,
        contracts: pools.map(
          (address) =>
            ({
              address,
              abi: VelodromePoolAbi,
              functionName: 'metadata',
              args: [],
            }) as const,
        ),
      },
    )

    if (blockNumber.status === 'failure') {
      logger.error('VelodromeExt: Failed to multicall with blockNumber')
      return []
    }

    let poolFees: (number | undefined)[] = []
    switch (factory.feeType) {
      case 'global': {
        const globalFees = await this.getOrUpdateGlobalFee(factory)
        poolFees = poolMetadata.map((metadata) => {
          if (metadata.status === 'failure') return undefined
          const isStable = metadata.result[4]
          return isStable ? globalFees.stableFee : globalFees.volatileFee
        })
        break
      }
      case 'getFee': {
        poolFees = await this.client
          .multicall({
            // Did not add blockNumber on purpose as it fails on rpcs in hyperevm
            allowFailure: true,
            contracts: _.zip(pools, poolMetadata).map(
              ([address, { result }]) =>
                ({
                  address: factory.address,
                  abi: VelodromeFactoryAbi,
                  functionName: 'getFee',
                  // Adding placeholder is fine if the pool doesnt exist
                  args: [address, result?.[4] ?? false],
                }) as const,
            ),
          })
          .then((result) =>
            result.map((fee) =>
              fee.status === 'success'
                ? Number(fee.result) / FEE_DECIMALS
                : undefined,
            ),
          )
        break
      }
      case 'pairFee': {
        poolFees = await this.client
          .multicall({
            // Did not add blockNumber on purpose as it fails on rpcs in hyperevm
            allowFailure: true,
            contracts: pools.map(
              (poolAddress) =>
                ({
                  address: factory.address,
                  abi: VelodromeFactoryAbi,
                  functionName: 'pairFee',
                  args: [poolAddress],
                }) as const,
            ),
          })
          .then((result) =>
            result.map((fee) =>
              fee.status === 'success'
                ? Number(fee.result) / FEE_DECIMALS
                : undefined,
            ),
          )
        break
      }
    }

    return Promise.all(
      _.zip(pools, poolMetadata, poolFees).map(
        async ([address, metadata, fee]) => {
          if (metadata.status === 'failure' || !fee)
            return {
              status: 'EMPTY',
              address,
              factory,
            } satisfies VelodromePoolTrackerEmpty

          const [, , reserve0, reserve1, isStable, t0, t1] = metadata.result
          const token0 = await this.tokenManager.findToken(t0)
          const token1 = await this.tokenManager.findToken(t1)
          if (!token0 || !token1) return

          return {
            status: 'ACTIVE',
            address,
            state: {
              token0: token0.toRToken,
              token1: token1.toRToken,
              isStable,
              reserve0: reserve0,
              reserve1: reserve1,
              fee,
            },
            blockNumber: blockNumber.result,
            factory,
          } satisfies VelodromePoolTrackerActive
        },
      ),
    ).then((x) => x.filter((x) => !!x))
  }

  private getPoolCode(pool: VelodromePoolTrackerActive): VelodromePoolCode {
    return VelodromePoolCode.from({
      address: pool.address,
      token0: pool.state.token0,
      token1: pool.state.token1,
      isStable: pool.state.isStable,
      reserve0: pool.state.reserve0,
      reserve1: pool.state.reserve1,
      fee: pool.state.fee,
      liquidityProvider: pool.state.isStable
        ? pool.factory.stableLiquidityProvider
        : pool.factory.volatileLiquidityProvider,
      buyGasCost: pool.factory.buyGasCost,
      sellGasCost: pool.factory.sellGasCost,
    })
  }

  private getPoolsFromPairs(tokenPairs: [Token, Token][]): {
    prefetched: VelodromePoolCode[]
    fetching: Promise<VelodromePoolCode[]>[]
  } {
    const prefetched: VelodromePoolCode[] = []
    const fetching: Promise<VelodromePoolCode[]>[] = []

    for (const factory of this.factories) {
      const poolAddrs = tokenPairs.flatMap(([token0, token1]) => {
        const stableAddr = this.computeVelodromeAddress(
          factory,
          token0,
          token1,
          true,
        )
        const volatileAddr = this.computeVelodromeAddress(
          factory,
          token0,
          token1,
          false,
        )
        return [stableAddr, volatileAddr]
      })

      const pools: [Address, VelodromePoolTracker | undefined][] =
        poolAddrs.map((pool) => [pool, this.pools.get(pool)])
      prefetched.push(
        ...pools.flatMap(([, pool]) =>
          pool && pool.status === 'ACTIVE' ? [this.getPoolCode(pool)] : [],
        ),
      )

      const poolsNotFound = pools.filter(([, pool]) => pool === undefined)
      const pending = this.getPools(
        factory,
        poolsNotFound.map(([poolAddr]) => poolAddr),
      ).then((pools) => {
        for (const pool of pools) this.upsertPoolTracker(pool)

        const newPools = pools
          .filter((pool) => pool.status === 'ACTIVE')
          .map((pool) => this.getPoolCode(pool))

        logger.info(`VelodromeExt: Found ${newPools.length} new pools`)
        return newPools
      })
      fetching.push(pending)
    }

    return {
      prefetched,
      fetching,
    }
  }

  /**
   * Only returns active pools
   */
  getPoolsForTokens(tokens: Token[]): {
    prefetched: VelodromePoolCode[]
    fetching: Promise<VelodromePoolCode[]>[]
  } {
    const tokenPairs = combinePairs(tokens)
    return this.getPoolsFromPairs(tokenPairs)
  }

  /**
   * Only returns active pools
   */
  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: VelodromePoolCode[]
    fetching: Promise<VelodromePoolCode[]>[]
  } {
    const tokenPairs = combinePairsBetween(tokens0, tokens1)
    return this.getPoolsFromPairs(tokenPairs)
  }

  getCurrentPoolCodes(): VelodromePoolCode[] {
    return this.pools
      .values()
      .filter((pool) => pool.status === 'ACTIVE')
      .map((pool) => this.getPoolCode(pool))
      .toArray()
  }

  private computeVelodromeAddress(
    factory: FactoryVelodrome,
    tokenA: Token,
    tokenB: Token,
    isStable: boolean,
  ): Address {
    const key = `${tokenA.address}${tokenB.address}${factory.address}${isStable}`
    const cached = this.addressCache.get(key)

    if (cached) return cached
    const addr = computeVelodromePoolAddress({
      factoryAddress: factory.address,
      tokenA,
      tokenB,
      isStable,
      initCodeHashManualOverride: factory.initCodeHash,
    })
    this.addressCache.set(key, addr)

    return addr
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.pools.size, {
      addressCacheSize: this.addressCache.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const activeCount = this.pools
      .values()
      .filter((tracker) => tracker.status === 'ACTIVE')
      .toArray().length
    const emptyCount = this.pools
      .values()
      .filter((tracker) => tracker.status === 'EMPTY')
      .toArray().length
    const poolsByStatus = { active: activeCount, empty: emptyCount }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.pools.size,
      poolsByStatus,
      {
        globalFeesCount: this.globalFees.size,
        factoryCount: this.factories.length,
        addressCacheSize: this.addressCache.size,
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
