import { logger } from '@oogabooga/core/logger'
import { beradromeTokenAbi } from '@oogabooga/graph/abi'
import type { Token } from '@oogabooga/graph/currency'
import {
  BeradromePoolCode,
  BeradromeRedeemPoolCode,
} from '@oogabooga/graph/router'
import {
  BeradromeRedeemRPool,
  BeradromeRPool,
  type RToken,
} from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  type Log,
  type PublicClient,
  parseAbiItem,
} from 'viem'
import { Counter } from './Counter.js'
import type { LogFilter2 } from './LogFilter2.js'
import { MemoryProfiler } from './MemoryProfiler.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { PermanentCache } from './PermanentCache.js'
import { TokenManager } from './TokenManager.js'
import { repeat } from './Utils.js'

/**
 * Each beradrome factory maps to a single pool
 */
export interface FactoryBeradrome {
  address: Address
}

enum PoolStatus {
  NoPool = 'NoPool',
  IgnorePool = 'IgnorePool',
  AddingPool = 'AddingPool',
  ValidPool = 'ValidPool',
  UpdatingPool = 'UpdatingPool',
}

interface PoolStateNotExist {
  status: PoolStatus.NoPool
}
interface PoolStateIgnorePool {
  status: PoolStatus.IgnorePool
}
interface PoolStateAddingPool {
  status: PoolStatus.AddingPool
  reserve0: bigint
  reserve1: bigint
  frReserve0: bigint
}
interface PoolStateValidPool {
  status: PoolStatus.ValidPool | PoolStatus.UpdatingPool
  poolCode: BeradromePoolCode
}

interface PoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  factory: Address
}

type PoolState =
  | PoolStateNotExist
  | PoolStateIgnorePool
  | PoolStateAddingPool
  | PoolStateValidPool

const BeradromeTokenEventListenAbi = [
  parseAbiItem(
    'event TOKEN__Buy(address indexed account, address indexed to, uint256 amount)',
  ),
  parseAbiItem(
    'event TOKEN__Sell(address indexed account, address indexed to, uint256 amount)',
  ),
  parseAbiItem(
    'event TOKEN__Exercise(address indexed account, address indexed to, uint256 amount)',
  ),
  parseAbiItem(
    'event TOKEN__Redeem(address indexed account, address indexed to, uint256 amount)',
  ),
]

export class BeradromeExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager

  readonly factories: Set<string>
  readonly poolMap: Map<string, PoolState> = new Map()
  readonly redeemPoolMap: Map<string, BeradromeRedeemPoolCode> = new Map()

  readonly logFilter: LogFilter2
  readonly taskCounter: Counter
  readonly poolPermanentCache: PermanentCache<PoolCacheRecord>
  watchedPools = 0
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('Beradrome')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factories: FactoryBeradrome[],
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)

    this.factories = new Set(factories.map((p) => p.address.toLowerCase()))

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `beradromeTokens-${this.multiCallAggregator.chainId}`,
      )
    this.taskCounter = new Counter(() => {
      // do nothing
    })
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `beradromePools-${this.multiCallAggregator.chainId}`,
    )

    this.logFilter = logFilter
    logFilter.addFilter(BeradromeTokenEventListenAbi, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        let eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const {
            args: { amount },
          } = decodeEventLog({
            abi: BeradromeTokenEventListenAbi,
            data: l.data,
            topics: l.topics,
          })
          const poolState = this.poolMap.get(l.address.toLowerCase())
          // check if pool exists if so add it
          if (!poolState || poolState.status === PoolStatus.NoPool) {
            ++eventUnknown
            // add the pool and check does not already exist
            if (amount !== undefined)
              this.addPoolsFromFactory(l.address as Address)
            return
          }
          if (poolState.status === PoolStatus.IgnorePool) {
            ++eventIgnore
            return
          }
          if (l.removed) {
            ++eventRemoved
            this.updatePoolState(poolState)
            return
          }
          if (amount !== undefined) {
            this.updatePoolState(poolState)
          }
          ++eventKnown
        })
        const blockNumber =
          logs.length > 0
            ? Number(logs[logs.length - 1].blockNumber || 0)
            : '<undefined>'
        const eventInfo = [
          eventKnown > 0 ? `${eventKnown} known` : '',
          eventIgnore > 0 ? `${eventIgnore} ignore` : '',
          eventUnknown > 0 ? `${eventUnknown} unknown` : '',
          eventRemoved > 0 ? `${eventRemoved} removed` : '',
        ]
          .filter((e) => e !== '')
          .join(', ')

        this.consoleLog(
          `Block ${blockNumber} ${logs.length} logs (${eventInfo}), jobs: ${this.taskCounter.counter}`,
        )
      } else {
        logger.extractorWarning(
          'Beradrome: Log collecting failed. Pools refetching',
        )
        Array.from(this.poolMap.values()).forEach((pc) => {
          this.updatePoolState(pc)
        })
      }
    })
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
      const hasFactory = this.factories.has(r.factory.toLowerCase())
      if (token0 && token1 && hasFactory && r.address) {
        if (cachedPools.has(r.address.toLowerCase())) return
        cachedPools.add(r.address.toLowerCase())
        const startTime = performance.now()
        this.taskCounter.inc()
        try {
          const { returnValues: reserves } =
            await this.multiCallAggregator.callContractSameBlock(
              r.address,
              beradromeTokenAbi,
              [
                ['mrvBASE', []],
                ['mrrBASE', []],
                ['mrrTOKEN', []],
                ['frBASE', []],
              ],
            )
          const [virtualReserve0, reserve0, reserve1, floorReserve0] =
            reserves as [bigint, bigint, bigint, bigint]
          this.addPoolWatching({
            address: r.address,
            token0,
            token1,
            virtualReserve0,
            reserve0,
            reserve1,
            frReserve0: floorReserve0,
            source: 'cache',
            addToCache: false,
            startTime,
          })
        } catch (_e) {
          this.taskCounter.dec()
          logger.extractorWarning(
            `Beradrome pool ${r.address} reading from cache failed`,
          )
          return
        }
        this.taskCounter.dec()
      }
    })
    this.consoleLog(`${cachedPools.size} pools were taken from cache`)
    await Promise.allSettled(promises)

    // Adding new pools not in cache
    for (const pool of this.factories) {
      if (!cachedPools.has(pool)) {
        this.consoleLog(`Add beradrome ${pool} not cached`)
        this.addPoolsFromFactory(pool as Address)
      }
    }

    this.consoleLog(
      `BeradromeExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  async updatePoolState(poolState: PoolState) {
    if (poolState.status !== PoolStatus.ValidPool) return
    this.taskCounter.inc()
    try {
      poolState.status = PoolStatus.UpdatingPool
      const pool = poolState.poolCode.pool
      const [frReserve0, reserve0, reserve1] = await this.getReserves(
        pool.address,
      )
      if (poolState.status !== PoolStatus.UpdatingPool) {
        // during await pool state was updated - don't touch it
        this.taskCounter.dec()
        return
      }
      pool.updateReserves(reserve0, reserve1)
      const redeemPool = this.redeemPoolMap.get(pool.address.toLowerCase())
      if (redeemPool) {
        redeemPool.pool.updateReserves(frReserve0, 0n)
      } else {
        logger.extractorWarning(
          `Beradrome Redeem pool ${pool.address} not found`,
        )
      }
      this.consoleLog(
        `Pool updated poolState ${pool.address} (${pool.token0.symbol}-${pool.token1.symbol}) ${reserve0} ${reserve1} ${frReserve0}`,
      )
      poolState.status = PoolStatus.ValidPool
    } catch (_e) {
      logger.extractorWarning(
        `Beradrome pool ${poolState.poolCode.pool.address} update fail`,
      )
    }
    this.taskCounter.dec()
  }

  getPoolsForTokens(tokensUnique: Token[]): {
    prefetched: (BeradromePoolCode | BeradromeRedeemPoolCode)[]
    fetching: Promise<BeradromePoolCode | BeradromeRedeemPoolCode | undefined>[]
  } {
    const prefetched: (BeradromePoolCode | BeradromeRedeemPoolCode)[] = []
    for (let i = 0; i < tokensUnique.length; ++i) {
      const t0 = tokensUnique[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = i + 1; j < tokensUnique.length; ++j) {
        const t1 = tokensUnique[j]
        this.factories.forEach((factory) => {
          const res = this.getPoolsForTokenPair(factory as Address, t0, t1)
          if (res) prefetched.push(...res)
        })
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: (BeradromePoolCode | BeradromeRedeemPoolCode)[]
    fetching: Promise<BeradromePoolCode | BeradromeRedeemPoolCode | undefined>[]
  } {
    const prefetched: (BeradromePoolCode | BeradromeRedeemPoolCode)[] = []
    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]
        this.factories.forEach((pools) => {
          const res = this.getPoolsForTokenPair(pools as Address, t0, t1)
          if (res) {
            prefetched.push(...res)
          }
        })
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  getPoolsForTokenPair(
    pool: Address,
    t0: Token,
    t1: Token,
  ): (BeradromePoolCode | BeradromeRedeemPoolCode)[] {
    const addrL = pool.toLowerCase()
    const poolState = this.poolMap.get(addrL)
    const poolCodes = []
    if (poolState) {
      if (
        (poolState.status === PoolStatus.ValidPool ||
          poolState.status === PoolStatus.UpdatingPool) &&
        poolState.poolCode.pool.token0.address === t0.address &&
        poolState.poolCode.pool.token1.address === t1.address
      )
        poolCodes.push(poolState.poolCode)
    }
    const redeemPool = this.redeemPoolMap.get(addrL)
    if (redeemPool) {
      if (
        redeemPool.pool.token0.address === t0.address &&
        redeemPool.pool.token1.address === t1.address
      ) {
        poolCodes.push(redeemPool)
      }
    }
    return poolCodes
  }

  async addPoolsFromFactory(factoryAddr: Address) {
    if (!this.factories.has(factoryAddr)) return

    try {
      const poolState = this.poolMap.get(factoryAddr.toLowerCase())
      if (poolState)
        if (
          poolState.status !== PoolStatus.NoPool &&
          poolState.status === PoolStatus.IgnorePool
        )
          return
      const [flrRes0, res0, res1] = await this.getReserves(factoryAddr)
      await this.addPoolByLog(factoryAddr, flrRes0, res0, res1)
    } catch (_e) {
      return
    }
    this.consoleLog(
      `Factory ${factoryAddr} pools were added, total: ${this.poolMap.size}`,
    )
  }

  async addPoolByLog(
    addr: Address,
    frReserve0: bigint,
    reserve0: bigint,
    reserve1: bigint,
  ): Promise<BeradromePoolCode | undefined> {
    const addrL = addr.toLowerCase()
    const poolState = this.poolMap.get(addrL)
    if (poolState) {
      if (poolState.status === PoolStatus.AddingPool) {
        poolState.reserve0 = reserve0
        poolState.reserve1 = reserve1
      }
      return
    }
    this.poolMap.set(addrL, {
      status: PoolStatus.AddingPool,
      reserve0,
      reserve1,
      frReserve0,
    })
    let token0
    let token1
    let virtualReserve0: bigint
    this.taskCounter.inc()
    const startTime = performance.now()
    try {
      // Check if pool is part of configured pools
      if (!this.factories.has(addrL)) {
        this.poolMap.set(addrL, { status: PoolStatus.IgnorePool })
        this.consoleLog(`ignore pool ${addr} (not in the list)`)
        return
      }
      // Immutable values
      const [token0Addr, _virtualReserve0] = await repeat(2, () => {
        return Promise.all([
          this.multiCallAggregator.callValue(addr, beradromeTokenAbi, 'BASE'),
          this.multiCallAggregator.callValue(
            addr,
            beradromeTokenAbi,
            'mrvBASE',
          ),
        ])
      })
      const token1Addr = addr
      const tokens = await Promise.all([
        this.tokenManager.findToken(token0Addr as Address),
        this.tokenManager.findToken(token1Addr as Address),
      ])
      token0 = tokens[0]
      token1 = tokens[1]
      virtualReserve0 = _virtualReserve0 as bigint
    } catch (_e) {
      this.taskCounter.dec()
      logger.extractorWarning(`Beradrome add pool ${addr} by log failed`)
      return
    }
    this.taskCounter.dec()
    const poolState2 = this.poolMap.get(addrL)
    if (!poolState2 || poolState2.status !== PoolStatus.AddingPool) return // pool status changed

    if (!token0 || !token1) {
      this.poolMap.set(addrL, { status: PoolStatus.IgnorePool })
      this.consoleLog(`ignore pool ${addr} (adding error)`)
      return
    }

    return this.addPoolWatching({
      address: addr,
      token0,
      token1,
      reserve0: poolState2.reserve0,
      virtualReserve0,
      frReserve0: frReserve0,
      reserve1: poolState2.reserve1,
      source: 'logs',
      addToCache: true,
      startTime,
    })
  }

  addPoolWatching(args: {
    address: Address
    token0: Token
    token1: Token
    virtualReserve0: bigint
    frReserve0: bigint
    reserve0: bigint
    reserve1: bigint
    source: string
    addToCache: boolean
    startTime?: number
  }) {
    const startTime =
      args.startTime === undefined ? performance.now() : args.startTime
    const pool = new BeradromeRPool({
      address: args.address,
      token0: args.token0.toRToken,
      token1: args.token1.toRToken,
      virtualReserve0: args.virtualReserve0,
      reserve0: args.reserve0,
      reserve1: args.reserve1,
    })
    const poolState: PoolState = {
      status: PoolStatus.ValidPool,
      poolCode: new BeradromePoolCode(pool),
    }
    this.poolMap.set(args.address.toLowerCase(), poolState)
    if (args.addToCache)
      this.poolPermanentCache.add({
        address: args.address,
        token0: args.token0.address,
        token1: args.token1.address,
        factory: args.address,
      })
    const delay = Math.round(performance.now() - startTime)
    ++this.watchedPools
    if (args.source !== 'cache')
      this.consoleLog(
        `add pool ${args.address} (${delay}ms, ${
          args.source
        }), watched pools total: ${this.watchedPools}/${
          this.poolMap.size + this.redeemPoolMap.size
        }`,
      )

    this.addRedeemPoolWatching({
      address: args.address,
      token0: args.token0,
      token1: args.token1,
      frReserve0: args.frReserve0,
    })

    return poolState.poolCode
  }

  // Added two artifical pools to allow redeeming
  addRedeemPoolWatching(args: {
    address: Address
    token0: Token
    token1: Token
    frReserve0: bigint
  }) {
    const redeemPool = new BeradromeRedeemRPool({
      address: args.address,
      token0: args.token0.toRToken,
      token1: args.token1.toRToken,
      reserve0: args.frReserve0,
    })
    const redeemPoolCode = new BeradromeRedeemPoolCode(redeemPool)
    this.redeemPoolMap.set(args.address.toLowerCase(), redeemPoolCode)
    ++this.watchedPools
  }

  getCurrentPoolCodes(): (BeradromePoolCode | BeradromeRedeemPoolCode)[] {
    const pools = Array.from(this.poolMap.values()).filter(
      (p) =>
        p.status === PoolStatus.ValidPool ||
        p.status === PoolStatus.UpdatingPool,
    ) as PoolStateValidPool[]
    return [...pools.map((p) => p.poolCode), ...this.redeemPoolMap.values()]
  }

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) || 0
      tokenMap.set(token as Token, num + 1)
    }
    Array.from(this.poolMap.values()).forEach((p) => {
      if (
        p.status === PoolStatus.ValidPool ||
        p.status === PoolStatus.UpdatingPool
      ) {
        add(p.poolCode.pool.token0)
        add(p.poolCode.pool.token1)
      }
    })
    // One way pools only
    Array.from(this.redeemPoolMap.values()).forEach((p) => {
      add(p.pool.token0)
      add(p.pool.token1)
    })
  }

  async getReserves(pool: Address) {
    const { returnValues: reserves } =
      await this.multiCallAggregator.callContractSameBlock(
        pool,
        beradromeTokenAbi,
        [
          ['frBASE', []],
          ['mrrBASE', []],
          ['mrrTOKEN', []],
        ],
      )
    return reserves as [bigint, bigint, bigint]
  }

  consoleLog(log: string) {
    logger.extractorInfo(
      `Beradrome-${this.multiCallAggregator.chainId}: ${log}`,
    )
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(
      this.poolMap.size + this.redeemPoolMap.size,
      {
        watchedPools: this.watchedPools,
        regularPoolCount: this.poolMap.size,
        redeemPoolCount: this.redeemPoolMap.size,
        factoryCount: this.factories.size,
      },
    )
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce<
      Record<string, number>
    >((acc, pool) => {
      const status = PoolStatus[pool.status]
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size + this.redeemPoolMap.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
        regularPoolCount: this.poolMap.size,
        redeemPoolCount: this.redeemPoolMap.size,
        factoryCount: this.factories.size,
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
