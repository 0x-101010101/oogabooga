import { logger } from '@oogabooga/core/logger'
import { ChainId, computeSushiSwapV3PoolAddress } from '@oogabooga/graph'
import type { Token } from '@oogabooga/graph/currency'
import type { ChainLiquidityProviders, PoolCode } from '@oogabooga/graph/router'
import type { Abi } from 'abitype'
import type { Address, Log, PublicClient } from 'viem'
import { Counter } from '../Counter.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { MultiCallAggregator } from '../MulticallAggregator.js'
import { PermanentCache } from '../PermanentCache.js'
import { TokenManager } from '../TokenManager.js'
import type { FeeSpacingMap } from '../UniV3'
import IiZumiFactory from './IiZiSwapFactory.json' with { type: 'json' }

import IiZumiPool from './IiZiSwapPool.json' with { type: 'json' }

import {
  PoolSyncState,
  QualityChecker,
  type QualityCheckerCallBackArg,
} from './IzumiQualityChecker.js'
import { IzumiEventsAbi, IzumiWatcher } from './IzumiWatcher.js'

const izumiFeeSpaceMap: FeeSpacingMap = {
  100: 1,
  400: 8,
  2000: 40,
  10_000: 200,
}

export const IzumiSupportedChainIds = [ChainId.BERACHAIN] as const

export type IzumiSupportedChainIds = (typeof IzumiSupportedChainIds)[number]

export interface FactoryIzumi {
  address: Address
  provider: ChainLiquidityProviders<IzumiSupportedChainIds>
  initCodeHash: string
  deployer?: Address
  feeSpacingMap?: FeeSpacingMap
}

interface PoolInfo {
  address: Address
  token0: Token
  token1: Token
  fee: number
  factory: FactoryIzumi
}

enum LogsProcessing {
  NotStarted = 'NotStarted',
  Starting = 'Starting',
  Started = 'Started',
}

interface PoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  fee: number
  factory: Address
}

export class IzumiExtractor {
  factories: FactoryIzumi[]
  factoryMap: Map<string, FactoryIzumi> = new Map()
  // tickHelperContract: Address
  multiCallAggregator: MultiCallAggregator
  tokenManager: TokenManager
  poolMap: Map<Address, IzumiWatcher> = new Map()
  emptyAddressSet: Set<Address> = new Set()
  poolPermanentCache: PermanentCache<PoolCacheRecord>
  otherFactoryPoolSet: Set<Address> = new Set()
  logFilter: LogFilter2
  logProcessingStatus = LogsProcessing.NotStarted
  taskCounter: Counter
  qualityChecker: QualityChecker
  lastProcessdBlock = -1
  watchedPools = 0
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('Izumi')

  constructor(
    client: PublicClient,
    // tickHelperContract: Address,
    factories: FactoryIzumi[],
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `IzumiTokens-${this.multiCallAggregator.chainId}`,
      )

    // this.tickHelperContract = tickHelperContract
    this.factories = factories
    factories.forEach((f) => {
      this.factoryMap.set(f.address.toLowerCase(), f)
    })
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `IzumiPools-${this.multiCallAggregator.chainId}`,
    )
    this.taskCounter = new Counter(() => {
      //if (count == 0) this.consoleLog(`All pools were updated`)
    })
    this.qualityChecker = new QualityChecker(
      200,
      (arg: QualityCheckerCallBackArg) => {
        const addr = arg.ethalonPool.address.toLowerCase() as Address
        if (arg.ethalonPool !== this.poolMap.get(addr)) return false // checked pool was replaced during checking
        if (arg.correctPool) this.poolMap.set(addr, arg.correctPool)
        this.consoleLog(
          `Pool ${arg.ethalonPool.address} quality check: ${arg.status} ` +
            `${arg.correctPool ? 'pool was updated ' : ''}` +
            `(${this.qualityChecker.totalMatchCounter}/${this.qualityChecker.totalCheckCounter})`,
        )
        if (
          arg.status !== PoolSyncState.Match &&
          arg.status !== PoolSyncState.ReservesMismatch
        )
          logger.extractorWarning(
            `Pool ${arg.ethalonPool.address} quality check: ${arg.status} ` +
              `${arg.correctPool ? 'pool was updated ' : ''}` +
              `(${this.qualityChecker.totalMatchCounter}/${this.qualityChecker.totalCheckCounter})`,
          )
        return true
      },
    )

    this.logFilter = logFilter
    logFilter.addFilter(IzumiEventsAbi, (logs?: Log[]) => {
      if (logs) {
        const blockNumber =
          logs.length > 0
            ? Number(logs[logs.length - 1].blockNumber || 0)
            : '<undefined>'
        try {
          const logNames = logs.map((l) => this.processLog(l))
          this.consoleLog(
            `Block ${blockNumber} ${logNames.length} logs: [${logNames}], jobs: ${this.taskCounter.counter}`,
          )
          if (logs.length > 0)
            this.lastProcessdBlock = Number(
              logs[logs.length - 1].blockNumber || 0,
            )
        } catch (_e) {
          logger.extractorWarning(`Block ${blockNumber} log process error`)
        }
      } else {
        logger.extractorWarning(
          'Izumi: Log collecting failed. Pools refetching',
        )
        Array.from(this.poolMap.values()).forEach((p) => {
          p.updatePoolState()
        })
      }
    })
  }

  // TODO: stop ?
  async start() {
    if (this.logProcessingStatus === LogsProcessing.NotStarted) {
      this.logProcessingStatus = LogsProcessing.Started
      const startTime = performance.now()

      if (this.tokenManager.tokens.size === 0)
        await this.tokenManager.addCachedTokens()

      // Add cached pools to watching
      const cachedPools: Map<string, PoolInfo> = new Map() // map instead of array to avoid duplicates
      const cachedRecords = await this.poolPermanentCache.getAllRecords()
      cachedRecords.forEach((r) => {
        const token0 = this.tokenManager.getKnownToken(r.token0)
        const token1 = this.tokenManager.getKnownToken(r.token1)
        const factory = this.factoryMap.get(r.factory.toLowerCase())
        if (token0 && token1 && factory && r.address && r.fee)
          cachedPools.set(r.address.toLowerCase(), {
            address: r.address,
            token0,
            token1,
            fee: r.fee,
            factory,
          })
      })
      const promises = Array.from(cachedPools.values())
        .map((p) => this.addPoolWatching(p, 'cache', false))
        .filter((w) => w !== undefined)
        .map((w) => (w as IzumiWatcher).statusAll())
      Promise.allSettled(promises).then((_) => {
        this.started = true
        this.consoleLog(
          `Extractor Izumi is ready (${Math.round(
            performance.now() - startTime,
          )}ms)`,
        )
      })
      this.consoleLog(`${cachedPools.size} pools were taken from cache`)
      this.consoleLog(
        `Izumi Extractor is started (${Math.round(
          performance.now() - startTime,
        )}ms)`,
      )
    }
  }

  processLog(l: Log): string {
    try {
      const pool = this.poolMap.get(l.address.toLowerCase() as Address)
      if (pool) {
        this.qualityChecker.processLog(l, pool)
        return pool.processLog(l)
      } else this.addPoolByAddress(l.address)
      return 'UnknPool'
    } catch (_e) {
      logger.extractorWarning(
        `Log processing for pool ${l.address} throwed an exception`,
        _e,
      )
      return 'Exception!!!'
    }
  }

  addPoolWatching(
    p: PoolInfo,
    source: 'cache' | 'request' | 'logs',
    addToCache = true,
    startTime = 0,
  ) {
    if (this.logProcessingStatus !== LogsProcessing.Started) {
      throw new Error(
        'Pools can be added only after Log processing have been started',
      )
    }
    const addrL = p.address.toLowerCase() as Address
    const watcherExisted = this.poolMap.get(addrL)
    if (watcherExisted) return watcherExisted
    if (this.otherFactoryPoolSet.has(addrL)) return

    const [t0, t1] = p.token0.sortsBefore(p.token1)
      ? [p.token0, p.token1]
      : [p.token1, p.token0]

    startTime = startTime || performance.now()
    const expectedPoolAddress = this.computeV3Address(p.factory, t0, t1, p.fee)
    if (addrL !== expectedPoolAddress.toLowerCase()) {
      this.consoleLog(`FakePool: ${p.address}`)
      this.otherFactoryPoolSet.add(addrL)
      return
    }
    const spacing = (p.factory.feeSpacingMap ?? izumiFeeSpaceMap)[p.fee]
    if (spacing === undefined) {
      this.consoleLog(
        `Unknown spacing for pool ${p.address} with fee = ${p.fee}. Pool is ignored`,
      )
      this.otherFactoryPoolSet.add(addrL)
      return
    }

    const watcher = new IzumiWatcher(
      p.factory.provider,
      expectedPoolAddress,
      // this.tickHelperContract,
      t0,
      t1,
      p.fee,
      spacing,
      this.multiCallAggregator,
      this.taskCounter,
    )
    watcher.updatePoolState()
    this.poolMap.set(p.address.toLowerCase() as Address, watcher) // lowercase because incoming events have lowcase addresses ((
    if (addToCache)
      this.poolPermanentCache.add({
        address: expectedPoolAddress,
        token0: t0.address as Address,
        token1: t1.address as Address,
        fee: p.fee,
        factory: p.factory.address,
      })
    watcher.once('isUpdated', () => {
      ++this.watchedPools
      if (source !== 'cache') {
        const delay = Math.round(performance.now() - startTime)
        this.consoleLog(
          `add pool ${expectedPoolAddress} ${t0.symbol}-${t1.symbol} (${delay}ms, ${source}), watched pools total: ${
            this.watchedPools
          }/${this.poolMap.size + this.emptyAddressSet.size}`,
        )
      }
    })
    return watcher
  }

  getWatchersForTokens(tokensUnique: Token[]): {
    prefetched: IzumiWatcher[]
    fetching: Promise<IzumiWatcher | undefined>[]
  } {
    const startTime = performance.now()
    const prefetched: IzumiWatcher[] = []
    const fetching: Promise<IzumiWatcher | undefined>[] = []
    for (let i = 0; i < tokensUnique.length; ++i) {
      const t0 = tokensUnique[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = i + 1; j < tokensUnique.length; ++j) {
        const t1 = tokensUnique[j]
        this.factories.forEach((factory) => {
          const feeSpacingMap = factory.feeSpacingMap ?? izumiFeeSpaceMap
          const fees = Object.keys(feeSpacingMap).map((f) => Number(f))
          fees.forEach((fee) => {
            const res = this.getWatchersForTokenPair(
              factory,
              fee,
              t0,
              t1,
              startTime,
            )
            if (res instanceof Promise) fetching.push(res)
            else if (res !== undefined) prefetched.push(res)
          })
        })
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getWatchersBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: IzumiWatcher[]
    fetching: Promise<IzumiWatcher | undefined>[]
  } {
    const startTime = performance.now()
    const prefetched: IzumiWatcher[] = []
    const fetching: Promise<IzumiWatcher | undefined>[] = []
    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]
        this.factories.forEach((factory) => {
          const feeSpacingMap = factory.feeSpacingMap ?? izumiFeeSpaceMap
          const fees = Object.keys(feeSpacingMap).map((f) => Number(f))
          fees.forEach((fee) => {
            const res = this.getWatchersForTokenPair(
              factory,
              fee,
              t0,
              t1,
              startTime,
            )
            if (res instanceof Promise) fetching.push(res)
            else if (res !== undefined) prefetched.push(res)
          })
        })
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getWatchersForTokenPair(
    factory: FactoryIzumi,
    fee: number,
    t0: Token,
    t1: Token,
    startTime: number,
  ): undefined | IzumiWatcher | Promise<IzumiWatcher | undefined> {
    const addr = this.computeV3Address(factory, t0, t1, fee)
    const addrL = addr.toLowerCase() as Address
    const pool = this.poolMap.get(addrL)
    if (pool) return pool
    if (this.emptyAddressSet.has(addr)) return
    const promise = this.multiCallAggregator
      .callValue(factory.address, IiZumiFactory.abi as Abi, 'pool', [
        t0.address,
        t1.address,
        fee,
      ])
      .then(
        (checkedAddress) => {
          if (checkedAddress === '0x0000000000000000000000000000000000000000') {
            this.emptyAddressSet.add(addr)
            return
          }
          const watcher = this.addPoolWatching(
            { address: addr, token0: t0, token1: t1, fee, factory },
            'request',
            true,
            startTime,
          )
          return watcher
        },
        (e) => {
          logger.error('error', e)
          return undefined
        },
      )
    return promise
  }

  async addPoolByAddress(address: Address) {
    if (this.otherFactoryPoolSet.has(address.toLowerCase() as Address)) return
    if (this.multiCallAggregator.chainId === undefined) return
    this.taskCounter.inc()
    try {
      this.emptyAddressSet.delete(address)
      const startTime = performance.now()
      const factoryAddress = await this.multiCallAggregator.callValue(
        address,
        IiZumiPool.abi as Abi,
        'factory',
      )
      const factory = this.factoryMap.get(
        (factoryAddress as Address).toLowerCase(),
      )
      if (factory !== undefined) {
        const [token0Address, token1Address, fee] = await Promise.all([
          this.multiCallAggregator.callValue(
            address,
            IiZumiPool.abi as Abi,
            'tokenX',
          ),
          this.multiCallAggregator.callValue(
            address,
            IiZumiPool.abi as Abi,
            'tokenY',
          ),
          this.multiCallAggregator.callValue(
            address,
            IiZumiPool.abi as Abi,
            'fee',
          ),
        ])
        const [token0, token1] = await Promise.all([
          this.tokenManager.findToken(token0Address as Address),
          this.tokenManager.findToken(token1Address as Address),
        ])
        if (token0 && token1) {
          this.addPoolWatching(
            { address, token0, token1, fee: fee as number, factory },
            'logs',
            true,
            startTime,
          )
          this.taskCounter.dec()
          return
        }
      }
    } catch (_e) {
      // adding pool failed - let's add its address in otherFactoryPoolSet in order to not
      // spent resources for in the future
      logger.extractorError(`addPoolByAddress ${address}`, _e)
    }
    this.taskCounter.dec()
    this.otherFactoryPoolSet.add(address.toLowerCase() as Address)
    logger.debug(
      `other factory pool ${address}, such pools known: ${this.otherFactoryPoolSet.size}`,
    )
  }

  getCurrentPoolCodes(): PoolCode[] {
    return Array.from(this.poolMap.values())
      .map((p) => p.getPoolCode())
      .filter((pc) => pc !== undefined) as PoolCode[]
  }

  // only for testing
  getStablePoolCodes(): PoolCode[] {
    return Array.from(this.poolMap.values())
      .map((p) => (p.isStable() ? p.getPoolCode() : undefined))
      .filter((pc) => pc !== undefined) as PoolCode[]
  }

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: Token) => {
      const num = tokenMap.get(token) || 0
      tokenMap.set(token, num + 1)
    }
    Array.from(this.poolMap.values()).forEach((p) => {
      add(p.token0)
      add(p.token1)
    })
  }

  readonly addressCache: Map<string, Address> = new Map()
  computeV3Address(
    factory: FactoryIzumi,
    tokenA: Token,
    tokenB: Token,
    fee: number,
  ): Address {
    const key = `${tokenA.address}${tokenB.address}${fee}${factory.address}`
    const cached = this.addressCache.get(key)
    if (cached) return cached
    const poolCreator = factory.deployer ?? factory.address
    const addr = computeSushiSwapV3PoolAddress({
      factoryAddress: poolCreator,
      tokenA,
      tokenB,
      fee,
      initCodeHashManualOverride: factory.initCodeHash,
    }) as Address
    this.addressCache.set(key, addr)
    return addr
  }

  consoleLog(log: string) {
    logger.info(`Iz-${this.multiCallAggregator.chainId}: ${log}`)
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      watchedPools: this.watchedPools,
      emptyAddressCount: this.emptyAddressSet.size,
      otherFactoryPoolCount: this.otherFactoryPoolSet.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce<
      Record<string, number>
    >((acc, pool) => {
      const isStable = pool.isStable()
      const status = isStable ? 'stable' : 'volatile'
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
        emptyAddressCount: this.emptyAddressSet.size,
        otherFactoryPoolCount: this.otherFactoryPoolSet.size,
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
