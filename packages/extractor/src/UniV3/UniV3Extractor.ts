import { AddressMap, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import type { Token } from '@oogabooga/graph/currency'
import {
  computeRamsesPoolAddress,
  computeSushiSwapV3PoolAddress,
  computeUniV3ClonePoolAddress,
} from '@oogabooga/graph/pool'
import type { ChainLiquidityProviders, PoolCode } from '@oogabooga/graph/router'
import IUniswapV3Factory from '@uniswap/v3-core/artifacts/contracts/UniswapV3Factory.sol/UniswapV3Factory.json' with {
  type: 'json',
}
import IUniswapV3Pool from '@uniswap/v3-core/artifacts/contracts/UniswapV3Pool.sol/UniswapV3Pool.json' with {
  type: 'json',
}
import type { Abi } from 'abitype'
import invariant from 'tiny-invariant'
import type { Address, Hex, Log, PublicClient } from 'viem'
import { Counter } from '../Counter.js'
import { KITTENSWAPV3_FACTORY_ABI } from '../Kittenswap/KittenSwapV3Factory.abi.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { MultiCallAggregator } from '../MulticallAggregator.js'
import { PermanentCache } from '../PermanentCache.js'
import {
  PoolSyncState,
  QualityChecker,
  type QualityCheckerCallBackArg,
} from '../QualityChecker.js'
import { TokenManager } from '../TokenManager.js'
import {
  UniV3EventsAbi,
  UniV3PoolWatcher,
  type UniV3SupportedChainIds,
} from './UniV3PoolWatcher.js'

export type FeeSpacingMap = Record<number, number>

export const uniswapFeeSpaceMap: FeeSpacingMap = {
  100: 1,
  500: 10,
  3000: 60,
  10_000: 200,
}

export interface FactoryV3 {
  address: Address
  provider: ChainLiquidityProviders<UniV3SupportedChainIds>
  feeSpacingMap?: FeeSpacingMap
  useTickSpacingAsKey?: boolean
  deploymentConfig:
    | {
        kind: 'standard'
        initCodeHash: Hex
        deployer?: Address
      }
    | {
        kind: 'clone'
        poolImplementation: Address
      }
    | {
        kind: 'ramses'
        deployer: Address
      }
  tickLens?: Address
  buyGasCost: number
  sellGasCost: number
}
interface PoolInfo {
  address: Address
  token0: Token
  token1: Token
  fee: number
  tickSpacing: number
  factory: FactoryV3
}

type PoolCacheFull = {
  token0: Token
  token1: Token
  address: Address
  fee: number
  tickSpacing: number
  factory: Address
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
  tickSpacing: number
  factory: Address
}

export class UniV3Extractor {
  factories: FactoryV3[]
  factoryMap: Map<string, FactoryV3> = new Map()
  defaultTickHelperContract: Address
  multiCallAggregator: MultiCallAggregator
  tokenManager: TokenManager
  poolMap: Map<Address, UniV3PoolWatcher> = new Map()
  poolMapUpdated: Map<string, UniV3PoolWatcher> = new Map()
  poolsCacheMap: AddressMap<PoolCacheRecord> = new AddressMap()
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
  private readonly ponderUrl: string

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('UniswapV3')

  constructor(
    client: PublicClient,
    tickHelperContract: Address,
    factories: FactoryV3[],
    cacheDir: string,
    logFilter: LogFilter2,
    ponderUrl: string,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.ponderUrl = ponderUrl
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `uniV3Tokens-${this.multiCallAggregator.chainId}`,
      )
    this.defaultTickHelperContract = tickHelperContract
    this.factories = factories
    factories.forEach((f) => {
      this.factoryMap.set(f.address.toLowerCase(), f)
    })
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `uniV3Pools-${this.multiCallAggregator.chainId}`,
    )
    this.taskCounter = new Counter(() => {
      //if (count == 0) this.consoleLog(`All pools were updated`)
    })
    this.qualityChecker = new QualityChecker(
      200,
      (arg: QualityCheckerCallBackArg) => {
        const addr = arg.ethalonPool.address.toLowerCase() as Address
        if (arg.ethalonPool !== this.poolMap.get(addr)) return false // checked pool was replaced during checking
        if (arg.correctPool) {
          this.poolMap.set(addr, arg.correctPool)
          this.poolMapUpdated.set(addr, arg.correctPool)
          arg.correctPool.on('PoolCodeWasChanged', (w) => {
            this.poolMapUpdated.set(
              (w as UniV3PoolWatcher).address.toLowerCase(),
              w,
            )
          })
        }
        this.consoleLog(
          `Pool ${arg.ethalonPool.address} quality check: ${arg.status} ` +
            `${arg.correctPool ? 'pool was updated ' : ''}` +
            `(${this.qualityChecker.totalMatchCounter}/${this.qualityChecker.totalCheckCounter})`,
        )
        if (
          arg.status !== PoolSyncState.Match &&
          arg.status !== PoolSyncState.ReservesMismatch
        )
          logger.warning('UniV3Ext: Pool quality check mismatch', {
            poolAddress: arg.ethalonPool.address,
            status: arg.status,
            correctPool: arg.correctPool,
            totalMatchCounter: this.qualityChecker.totalMatchCounter,
            totalCheckCounter: this.qualityChecker.totalCheckCounter,
          })
        return true
      },
    )

    this.logFilter = logFilter
    logFilter.addFilter(UniV3EventsAbi, (logs?: Log[]) => {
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
        } catch (e) {
          logger.extractorError(`Block ${blockNumber} log process error`, e)
        }
      } else {
        logger.extractorError('UniV2: Log collecting failed. Pools refetching')
        Array.from(this.poolMap.values()).forEach((p) => {
          p.updatePoolState()
        })
      }
    })
  }

  async start() {
    if (this.logProcessingStatus === LogsProcessing.NotStarted) {
      this.logProcessingStatus = LogsProcessing.Started
      const startTime = performance.now()

      if (this.tokenManager.tokens.size === 0) {
        await this.tokenManager.addCachedTokens()
      }

      const tokens = this.tokenManager.tokens.values().toArray()
      const tokenPairs = tokens.flatMap((tokenA, i) =>
        tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
      )

      const onchainPools = await this.queryPoolsMetadata()
      const cachedRecords = this.poolPermanentCache.getAllRecordsSync()

      onchainPools.forEach((p) => {
        this.poolsCacheMap.set(p.address, p)
      })

      const validPoolsSet = this.getPrefetchedPoolsForTokenPairs(
        tokenPairs,
        cachedRecords,
      )

      const { fulfilledTruthyCount, fulfilledCount } =
        await this.addPoolsFromFactory(validPoolsSet)

      logger.info(
        `ExtractorV3 is ready, ${fulfilledTruthyCount}/${fulfilledCount} pools ready (${Math.round(
          performance.now() - startTime,
        )}ms)`,
      )
      this.started = true
    }
  }

  async addPoolsFromFactory(validPoolsSet: PoolCacheFull[]) {
    const perBatch = 4
    let fulfilledCount = 0
    let fulfilledTruthyCount = 0

    const promises = validPoolsSet.map((p) => {
      return this.getWatchersForTokenPair(
        this.factoryMap.get(p.factory.toLowerCase())!,
        p.fee,
        p.token0,
        p.token1,
        p.fee,
        p.address,
      )
    })

    const batchSize = Math.ceil(promises.length / perBatch)
    for (let i = 0; i < promises.length; i += batchSize) {
      const chunk = promises.slice(i, i + batchSize)
      const settled = await Promise.allSettled(chunk)

      for (const s of settled) {
        if (s.status === 'fulfilled') {
          fulfilledCount += 1
          if (s.value !== undefined && s.value !== null)
            fulfilledTruthyCount += 1
        }
      }

      const done = Math.min(i + batchSize, promises.length)
      logger.info(
        `ExtractorV3: fetched ${done}/${promises.length} pool states (batch ${Math.ceil(done / batchSize)})`,
      )
    }

    return { fulfilledCount, fulfilledTruthyCount }
  }

  processLog(l: Log): string {
    try {
      const pool = this.poolMap.get(l.address.toLowerCase() as Address)
      if (pool) {
        this.qualityChecker.processLog(l, pool)
        return pool.processLog(l)
      } else this.addPoolByAddress(l.address)
      return 'UnknPool'
    } catch (e) {
      logger.extractorError(
        `Log processing for pool ${l.address} throwed an exception`,
        e,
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
      logger.extractorWarning(`FakePool: ${p.address}`)
      this.otherFactoryPoolSet.add(addrL)
      return
    }
    const spacing = (p.factory.feeSpacingMap ?? uniswapFeeSpaceMap)[p.fee]
    if (spacing === undefined) {
      logger.extractorWarning(
        `Unknown spacing for pool ${p.address} with fee = ${p.fee}. Pool is ignored`,
      )
      this.otherFactoryPoolSet.add(addrL)
      return
    }

    const watcher = new UniV3PoolWatcher(
      p.factory,
      expectedPoolAddress,
      p.factory.tickLens ?? this.defaultTickHelperContract,
      t0,
      t1,
      spacing,
      this.multiCallAggregator,
      this.taskCounter,
    )
    watcher.updatePoolState()
    this.poolMap.set(addrL, watcher) // lowercase because incoming events have lowcase addresses ((
    this.poolMapUpdated.set(addrL, watcher)
    const existsInCache = this.poolPermanentCache.findFirstBySync(
      'address',
      expectedPoolAddress,
    )
    if (addToCache && !existsInCache) {
      this.poolPermanentCache.add({
        address: expectedPoolAddress,
        token0: t0.address as Address,
        token1: t1.address as Address,
        fee: p.fee,
        tickSpacing: p.tickSpacing,
        factory: p.factory.address,
      })
    }
    watcher.once('isUpdated', () => {
      ++this.watchedPools
      if (source !== 'cache') {
        const delay = Math.round(performance.now() - startTime)
        this.consoleLog(
          `add pool ${expectedPoolAddress} ${t0.symbol} ${t1.symbol} (${delay}ms, ${source}), watched pools total: ${
            this.watchedPools
          }/${this.poolMap.size + this.emptyAddressSet.size}`,
        )
      }
    })
    watcher.on('PoolCodeWasChanged', (w) => {
      this.poolMapUpdated.set((w as UniV3PoolWatcher).address.toLowerCase(), w)
    })
    return watcher
  }

  async queryPoolsMetadata() {
    const pools: PoolCacheRecord[] = []
    let hasNextPage = true
    let endCursor: string | null = null

    while (hasNextPage) {
      const queryString = `{
        uniV3Pools(
           limit: 1000,
              ${endCursor ? `after: "${endCursor}",` : ''}
          where: {AND: {chainId: ${this.multiCallAggregator.chainId}}}
        ) {
          items {
            factory
            address
            chainId
            token0
            token1
            fee
          }
          pageInfo {
            hasNextPage
                  endCursor
          }
        }
      }`

      const request: Request = new Request(this.ponderUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: queryString,
        }),
      })

      const [err, res] = await reliableFetchJson(z.any(), request)
      if (err) break

      pools.push(...res.data.uniV3Pools.items)
      endCursor = res.data.uniV3Pools.pageInfo.endCursor
      hasNextPage = res.data.uniV3Pools.pageInfo.hasNextPage
    }

    return pools
  }

  private getPrefetchedPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
    cachedPools: PoolCacheRecord[],
  ) {
    const allPools = cachedPools.flatMap((pool) => {
      if (!this.factoryMap.get(pool.factory.toLowerCase())) return []
      const pooltoken0 = this.tokenManager.getKnownToken(pool.token0)
      const pooltoken1 = this.tokenManager.getKnownToken(pool.token1)

      if (!pooltoken0) {
        this.tokenManager.findToken(pool.token0)
        return []
      }
      if (!pooltoken1) {
        this.tokenManager.findToken(pool.token1)
        return []
      }
      return { ...pool, token0: pooltoken0, token1: pooltoken1 }
    })

    const poolIndex = this.buildPoolIndex(allPools)
    const seenPools = new Set<string>()
    const eligablePools: PoolCacheFull[] = []

    for (const [tokenA, tokenB] of tokenPairs) {
      const key = this.pairKey(tokenA.address, tokenB.address)
      if (seenPools.has(key)) continue
      seenPools.add(key)

      const bucket = poolIndex.get(key)
      if (bucket) eligablePools.push(...bucket)
    }
    return eligablePools
  }

  getWatchersForTokens(tokens: Token[]) {
    const startTime = performance.now()
    const prefetched: UniV3PoolWatcher[] = []
    const fetching: Promise<UniV3PoolWatcher | undefined>[] = []

    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    const cachedRecords = this.poolsCacheMap.values().toArray()
    const validPools = this.getPrefetchedPoolsForTokenPairs(
      tokenPairs,
      cachedRecords,
    )
    for (const p of validPools) {
      const res = this.getWatchersForTokenPair(
        this.factoryMap.get(p.factory.toLowerCase())!,
        p.fee,
        p.token0,
        p.token1,
        startTime,
        p.address,
        true,
      )
      if (res instanceof Promise) fetching.push(res)
      else if (res !== undefined) prefetched.push(res)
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
    prefetched: UniV3PoolWatcher[]
    fetching: Promise<UniV3PoolWatcher | undefined>[]
  } {
    const startTime = performance.now()
    const prefetched: UniV3PoolWatcher[] = []
    const fetching: Promise<UniV3PoolWatcher | undefined>[] = []

    const cachedRecords = this.poolsCacheMap.values().toArray()
    const cachedPoolsTokens = new Map(
      cachedRecords.map((cp) => [
        `${cp.token0.toLowerCase()}${cp.token1.toLowerCase()}`,
        cp,
      ]),
    )
    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address)

      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]
        const tokenId = `${t0.address.toLowerCase()}${t1.address.toLowerCase()}`
        const pool = cachedPoolsTokens.get(tokenId)
        if (!pool) continue

        const res = this.getWatchersForTokenPair(
          this.factoryMap.get(pool.factory.toLowerCase())!,
          pool.fee,
          t0,
          t1,
          startTime,
          pool.address,
          true,
        )
        if (res instanceof Promise) fetching.push(res)
        else if (res !== undefined) prefetched.push(res)
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getWatchersForTokenPair(
    factory: FactoryV3,
    fee: number,
    t0: Token,
    t1: Token,
    startTime: number,
    address: Address,
    addToCache = false,
  ): undefined | UniV3PoolWatcher | Promise<UniV3PoolWatcher | undefined> {
    const addr = address
    const addrL = addr.toLowerCase() as Address
    const pool = this.poolMap.get(addrL)
    if (pool) return pool
    if (this.emptyAddressSet.has(addr)) return
    const factoryAbi = factory.useTickSpacingAsKey
      ? KITTENSWAPV3_FACTORY_ABI
      : IUniswapV3Factory.abi
    const tickSpacing = (factory.feeSpacingMap ?? uniswapFeeSpaceMap)?.[fee]
    if (!tickSpacing) return undefined
    const feeOrTickSpacing = factory.useTickSpacingAsKey ? tickSpacing : fee

    const promise = this.multiCallAggregator
      .callValue(factory.address, factoryAbi as Abi, 'getPool', [
        t0.address,
        t1.address,
        feeOrTickSpacing,
      ])
      .then(
        (checkedAddress) => {
          if (checkedAddress === '0x0000000000000000000000000000000000000000') {
            this.emptyAddressSet.add(addr)
            return
          }
          const watcher = this.addPoolWatching(
            {
              address: addr,
              token0: t0,
              token1: t1,
              fee,
              factory,
              tickSpacing,
            },
            'request',
            addToCache,
            startTime,
          )
          return watcher
        },
        (e) => {
          logger.error(e)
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
        IUniswapV3Pool.abi as Abi,
        'factory',
      )
      const factory = this.factoryMap.get(
        (factoryAddress as Address).toLowerCase(),
      )
      if (factory !== undefined) {
        const [token0Address, token1Address, fee, tickSpacing] =
          await Promise.all([
            this.multiCallAggregator.callValue(
              address,
              IUniswapV3Pool.abi as Abi,
              'token0',
            ),
            this.multiCallAggregator.callValue(
              address,
              IUniswapV3Pool.abi as Abi,
              'token1',
            ),
            this.multiCallAggregator.callValue(
              address,
              IUniswapV3Pool.abi as Abi,
              'fee',
            ),
            this.multiCallAggregator.callValue(
              address,
              IUniswapV3Pool.abi as Abi,
              'tickSpacing',
            ),
          ])
        const [token0, token1] = await Promise.all([
          this.tokenManager.findToken(token0Address as Address),
          this.tokenManager.findToken(token1Address as Address),
        ])
        if (token0 && token1) {
          this.addPoolWatching(
            {
              address,
              token0,
              token1,
              fee: fee as number,
              factory,
              tickSpacing: tickSpacing as number,
            },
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

  // side effect: updated pools list is cleared
  getUpdatedPoolCodes(): PoolCode[] {
    const res = Array.from(this.poolMapUpdated.values())
      .map((p) => p.getPoolCode())
      .filter((pc) => pc !== undefined) as PoolCode[]
    res.forEach((p) => {
      this.poolMapUpdated.delete(p.pool.address.toLowerCase())
    })
    return res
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
    factory: FactoryV3,
    tokenA: Token,
    tokenB: Token,
    fee: number,
  ): Address {
    const key = `${tokenA.address}${tokenB.address}${fee}${factory.address}`
    const cached = this.addressCache.get(key)
    if (cached) return cached

    let addr: Address
    // Due to addr being potentially unassigned this code becomes safe if new kinds get added
    switch (factory.deploymentConfig.kind) {
      case 'clone': {
        const tickSpacing = factory.feeSpacingMap?.[fee]
        invariant(tickSpacing, 'Tick spacing not found')
        addr = computeUniV3ClonePoolAddress({
          factoryAddress: factory.address,
          tokenA,
          tokenB,
          tickSpacing,
          poolImplementation: factory.deploymentConfig.poolImplementation,
        })
        break
      }
      case 'standard': {
        const poolCreator = factory.deploymentConfig.deployer ?? factory.address
        addr = computeSushiSwapV3PoolAddress({
          factoryAddress: poolCreator,
          tokenA,
          tokenB,
          fee,
          initCodeHashManualOverride: factory.deploymentConfig.initCodeHash,
        })
        break
      }
      case 'ramses': {
        const tickSpacing = factory.feeSpacingMap?.[fee]
        invariant(tickSpacing, 'Tick spacing not found')
        addr = computeRamsesPoolAddress({
          deployer: factory.deploymentConfig.deployer,
          tokenA,
          tokenB,
          tickSpacing,
        })
        break
      }
    }
    this.addressCache.set(key, addr)
    return addr
  }

  pairKey = (a: Address, b: Address) => {
    const [x, y] = [a.toLowerCase(), b.toLowerCase()]
    return x < y ? `${x}:${y}` : `${y}:${x}`
  }

  buildPoolIndex = (allPools: PoolCacheFull[]) => {
    const idx = new Map<string, PoolCacheFull[]>()
    for (const p of allPools) {
      const key = this.pairKey(p.token0.address, p.token1.address)
      const bucket = idx.get(key)
      if (bucket) bucket.push(p)
      else idx.set(key, [p])
    }
    return idx
  }

  consoleLog(log: string) {
    logger.info(`V3-${this.multiCallAggregator.chainId}: ${log}`)
  }

  isStarted() {
    return this.started
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      watchedPools: this.watchedPools,
      poolMapUpdatedCount: this.poolMapUpdated.size,
      emptyAddressCount: this.emptyAddressSet.size,
      factoryCount: this.factories.length,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce(
      (acc, pool) => {
        const isStable = pool.isStable()
        const status = isStable ? 'stable' : 'volatile'
        acc[status] = (acc[status] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        poolMapUpdatedCount: this.poolMapUpdated.size,
        watchedPools: this.watchedPools,
        emptyAddressCount: this.emptyAddressSet.size,
        factoryCount: this.factories.length,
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
