import { AddressMap, multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { Token } from '@oogabooga/graph/currency'
import { HyperBrickPoolCode } from '@oogabooga/graph/router'
import {
  type BinMap,
  HyperBrickRPool,
  type RToken,
} from '@oogabooga/graph/tines'
import { sleep } from 'bun'
import {
  type Address,
  decodeEventLog,
  getAddress,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../Bex/types'
import { Counter } from '../Counter.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { OBReaderAbi } from '../OBReader.abi'
import { PermanentCache } from '../PermanentCache.js'
import type { TokenManager } from '../TokenManager.js'
import { hyperBrickFactoryAbi } from './abi/HyperBrickFactory.abi.js'
import { HyperBrickPairABI } from './abi/HyperBrickPair.abi.js'
import { HyperBrickFiEventsAbi } from './HyperBrickEvents.js'
import type {
  Bin,
  FactoryHyperBrick,
  HyperBrickPoolCacheRecord,
  HyperBrickPoolState,
} from './types.js'
import { computeTraderJoeAddress } from './util.js'

export class HyperBrickExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  readonly factory: FactoryHyperBrick
  readonly taskCounter: Counter
  readonly obReader: Address
  private readonly memoryProfiler = new MemoryProfiler('HyperBrickExtractor')

  readonly poolState: AddressMap<HyperBrickPoolState> = new AddressMap()
  readonly poolPermanentCache: PermanentCache<HyperBrickPoolCacheRecord>
  readonly fakePoolsCache: PermanentCache<{ address: Address }>

  public latestBlock = 0n
  public watchedPools = 0
  public started = false
  public fakePoolRecords: Address[] = []
  public cachePoolRecords: Address[] = []

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: FactoryHyperBrick,
    cacheDir: string,
    obReader: Address,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.obReader = obReader
    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    this.taskCounter = new Counter(() => {
      // do nothing
    })

    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `${this.factory.provider}-Pools-V1-${this.client.chain?.id}`,
    )
    this.fakePoolsCache = new PermanentCache(
      cacheDir,
      `${this.factory.provider}-fake-pools-V1-${this.client.chain?.id}`,
    )

    logFilter.addFilter(HyperBrickFiEventsAbi, (logs?: Log[]) => {
      if (!logs) {
        logger.warning(
          'HyperBrick Extractor: Log collecting failed. Pools refetching',
        )
        return this.updateVaultAssetPrices()
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>

      const blockNumber = Number(logs[logs.length - 1].blockNumber) ?? undefined

      try {
        for (const log of logs) {
          const eventType = this.processLog(log)
          eventTypeCount[eventType] += 1
        }
      } catch (e) {
        logger.extractorError(`Block ${blockNumber} log process error`, e)
      }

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
        `HyperBrick Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo}) jobs: ${this.taskCounter.counter}`,
      )
    })

    this.fakePoolsCache.getAllRecords().then((fp) => {
      this.fakePoolRecords = fp.map((fp) => fp.address)
    })
    this.poolPermanentCache.getAllRecords().then((p) => {
      this.cachePoolRecords = p.map((p) => getAddress(p.address))
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('HyperBrick Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    if (!isAddressEqual(log.address, this.factory.factory)) return 'eventIgnore'

    const poolTracker = this.poolState.get(log.address)
    if (!poolTracker) {
      this.addOrUpdatePool(log.address, undefined, undefined, true)
      return 'eventIgnore'
    }

    if (poolTracker && log.removed) {
      this.fetchPoolState([
        {
          address: poolTracker.address,
          token0: poolTracker.token0,
          token1: poolTracker.token1,
        },
      ])
      return 'eventRemoved'
    }

    if (isAddressEqual(log.address, poolTracker.address)) {
      const { eventName } = decodeEventLog({
        abi: HyperBrickPairABI,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'Swap':
        case 'DepositedToBins':
        case 'WithdrawnFromBins': {
          this.fetchPoolState(
            [
              {
                address: poolTracker.address,
                token0: poolTracker.token0,
                token1: poolTracker.token1,
              },
            ],
            false,
          )
        }
      }
    }
    if (isAddressEqual(log.address, this.factory.factory)) {
      const { args, eventName } = decodeEventLog({
        abi: hyperBrickFactoryAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'LBPairCreated': {
          this.addOrUpdatePool(args.LBPair, args.tokenX, args.tokenY, true)
          return 'eventKnown'
        }
      }
    }
    return 'eventIgnore'
  }

  async start() {
    const startTime = performance.now()

    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }
    await this.addPoolsFromFactory(startTime)

    logger.extractorInfo(
      `HyperBrick Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
  }

  async updateVaultAssetPrices() {
    const allVaults = this.poolState.values().toArray()

    const { blockNumber, results: updatedBins } = await multicallWithBlock(
      this.client,
      {
        contracts: allVaults.map(
          (pair) =>
            ({
              address: this.obReader,
              abi: OBReaderAbi,
              functionName: 'getHyperBrickBinSnapshot',
              args: [pair.address, this.factory.defaultBinThreshold],
            }) as const,
        ),

        allowFailure: false,
      },
    )

    if (this.latestBlock >= blockNumber) {
      logger.info(`ERC4626Ext: outdated block ${blockNumber}`)
      return
    }

    for (const [
      vaultState,
      [activeId, binStep, baseFactorBps, binsF, binsB],
    ] of _.zip(allVaults, updatedBins)) {
      const vaultAsset = vaultState.address
      const vault = this.poolState.get(vaultAsset)

      if (vault) {
        this.taskCounter.inc()

        const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
        const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
        const isValidPairX = this.validatePairBinReserves(binsB, [
          reserve0,
          reserve1,
        ])
        const isValidPairY = this.validatePairBinReserves(binsF, [
          reserve0,
          reserve1,
        ])

        vault.binsF = binsF.reduce((binMap: BinMap, currentBin) => {
          binMap[currentBin.id] = currentBin
          return binMap
        }, {})

        vault.binsB = binsB.reduce((binMap: BinMap, currentBin) => {
          binMap[currentBin.id] = currentBin
          return binMap
        }, {})

        vault.activeId = activeId
        vault.binStep = binStep
        vault.reserve0 = reserve0
        vault.reserve1 = reserve1
        vault.isValidPairX = isValidPairX
        vault.isValidPairY = isValidPairY
        vault.baseFactorBps = BigInt(baseFactorBps)

        this.taskCounter.dec()
        this.poolState.set(vaultAsset, vault)
      }
    }
    this.latestBlock = blockNumber
  }
  async getAllPairAddresses(startIndex: number, endIndex: number) {
    const poolAddresses = await this.client.multicall({
      allowFailure: false,
      contracts: Array.from(
        { length: Math.max(0, endIndex - startIndex) },
        (_, i) => startIndex + i,
      ).map(
        (idx) =>
          ({
            address: this.factory.factory,
            abi: hyperBrickFactoryAbi,
            functionName: 'getLBPairAtIndex',
            args: [BigInt(idx)],
          }) as const,
      ),
    })

    const poolStates = await Promise.all(
      poolAddresses.map((poolAddress) => {
        return this.getPoolTokenPair(poolAddress)
      }),
    )
    return poolStates
  }

  async addPoolsFromFactory(startTime: number) {
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    let poolCache: Omit<HyperBrickPoolCacheRecord, 'binBLen' | 'binFLen'>[] =
      cachedRecords

    const allPairsLength = await this.client.readContract({
      address: this.factory.factory,
      abi: hyperBrickFactoryAbi,
      functionName: 'getNumberOfLBPairs',
    })

    if (cachedRecords.length < Number(allPairsLength)) {
      const newPools = await this.getAllPairAddresses(
        Number(cachedRecords.length),
        Number(allPairsLength),
      )
      poolCache = [...poolCache, ...newPools]
    }

    const perBatch = 10
    const batchLen = Math.ceil(poolCache.length / perBatch)

    const poolStates = Array.from({ length: batchLen }, (_, i) => {
      const start = i * perBatch
      const end = Math.min(start + perBatch, poolCache.length)
      const batch = poolCache.slice(start, end)

      return batch.flatMap((pair) => {
        const token0 = this.tokenManager.getKnownToken(pair.token0)?.toRToken
        const token1 = this.tokenManager.getKnownToken(pair.token1)?.toRToken

        if (!token0) {
          logger.extractorWarning(
            `HyperBrick Extractor: unknown vault token ${pair.token0}`,
          )
          this.tokenManager.findToken(pair.token0)
          return []
        }
        if (!token1) {
          logger.extractorWarning(
            `HyperBrick Extractor: unknown asset token ${pair.token1}`,
          )
          this.tokenManager.findToken(pair.token1)
          return []
        }

        return [{ address: pair.address, token0, token1 }]
      })
    })

    const tasks = poolStates
      .map((p) => {
        return () => this.fetchPoolState(p)
      })
      .filter((t) => t !== undefined)

    const total = poolCache.length
    let fulfilledCount = 0
    let fulfilledTruthyCount = 0

    const batchSize = Math.ceil(tasks.length / perBatch)
    for (let i = 0; i < tasks.length; i += batchSize) {
      const chunk = tasks.slice(i, i + batchSize)
      const settled = await Promise.allSettled(chunk.map((fn) => fn()))

      for (const s of settled) {
        if (s.status === 'fulfilled') {
          fulfilledCount += 1
          if (s.value !== undefined && s.value !== null)
            fulfilledTruthyCount += 1
        }
      }

      const done = Math.min(i + batchSize, total)
      logger.info(
        `HyperBrick Extractor: fetched ${done}/${total} pool states (batch ${Math.ceil(done / batchSize)})`,
      )

      if (done < total) await sleep(800)
    }

    logger.info(
      `HyperBrick Extractor is ready, ${fulfilledTruthyCount}/${fulfilledCount} pools ready (${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
    logger.info(`${poolCache.length} pools were taken from cache`)
  }

  async addOrUpdatePool(
    pool: Address,
    _token0?: Address,
    _token1?: Address,
    addToCache = false,
  ): Promise<void> {
    let token0: Token | undefined
    let token1: Token | undefined

    this.taskCounter.inc()
    const factory = await this.client.readContract({
      address: pool,
      abi: HyperBrickPairABI,
      functionName: 'getFactory',
    })

    if (!isAddressEqual(factory, this.factory.factory)) {
      this.taskCounter.dec()
      return
    }
    if (_token0 && _token1) {
      token0 = this.tokenManager.getKnownToken(_token0)
      token1 = this.tokenManager.getKnownToken(_token1)
    } else {
      const { token0: t0, token1: t1 } = await this.getPoolTokenPair(pool)
      token0 = this.tokenManager.getKnownToken(t0 as Address)
      token1 = this.tokenManager.getKnownToken(t1 as Address)
      _token0 = t0
      _token1 = t1
    }

    if (!token0) {
      this.taskCounter.dec()
      this.tokenManager.findToken(_token0)
      throw new Error(
        `Failed to initialize token0 for pool: ${pool} ${_token0}`,
      )
    }

    if (!token1) {
      this.taskCounter.dec()
      this.tokenManager.findToken(_token1)
      throw new Error(
        `Failed to initialize token1 for pool: ${pool} ${_token1}`,
      )
    }

    try {
      await this.fetchPoolState(
        [{ address: pool, token0: token0.toRToken, token1: token1.toRToken }],
        addToCache,
      )

      this.taskCounter.dec()
      ++this.watchedPools
    } catch (e) {
      logger.extractorError(`Ext2 pool ${pool} reading from cache failed`, e)
      this.taskCounter.dec()
      return
    }
  }

  private validatePairBinReserves(
    bin: readonly Bin[],
    reserves: [bigint, bigint],
  ) {
    if (bin.length <= 1) return false
    if (reserves[0] === 0n && reserves[1] === 0n) return false
    if (bin[0].reserveX === 0n && bin[0].reserveY === 0n) {
      return false
    }
    return true
  }

  async fetchPoolState(
    pools: {
      token0: RToken
      token1: RToken
      address: Address
    }[],
    addToCache = false,
  ) {
    this.taskCounter.inc()
    const currPools: HyperBrickPoolState[] = []

    try {
      const { results } = await multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: pools.map(
          (p) =>
            ({
              address: this.obReader,
              abi: OBReaderAbi,
              functionName: 'getHyperBrickBinSnapshot',
              args: [p.address, this.factory.defaultBinThreshold],
            }) as const,
        ),
      })

      for (const [
        { address: poolAddress, token0, token1 },
        [activeId, binStep, baseFactorBps, binsF, binsB],
      ] of _.zip(pools, results)) {
        const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
        const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
        const isValidPairX = this.validatePairBinReserves(binsB, [
          reserve0,
          reserve1,
        ])
        const isValidPairY = this.validatePairBinReserves(binsF, [
          reserve0,
          reserve1,
        ])
        const binsFMap = binsF.reduce((binMap: BinMap, currentBin) => {
          binMap[currentBin.id] = currentBin
          return binMap
        }, {})

        const binsBMap = binsB.reduce((binMap: BinMap, currentBin) => {
          binMap[currentBin.id] = currentBin
          return binMap
        }, {})

        const poolState: HyperBrickPoolState = {
          address: poolAddress,
          token0: token0,
          token1: token1,
          reserve0,
          reserve1,
          activeId,
          binStep,
          baseFactorBps: BigInt(baseFactorBps),
          binsB: binsBMap,
          binsF: binsFMap,
          isValidPairX,
          isValidPairY,
        }

        const existsInCache = await this.poolPermanentCache.findFirstBy(
          'address',
          poolAddress,
        )

        if (!existsInCache || addToCache) {
          this.poolPermanentCache.add({
            address: poolAddress,
            token0: token0.address,
            token1: token1.address,
            factory: this.factory.factory,
            binFLen: binsF.length,
            binBLen: binsB.length,
          })
        }

        this.poolState.set(poolAddress, poolState)
        this.taskCounter.dec()

        currPools.push(poolState)
      }
    } catch (error) {
      logger.extractorError(
        `HyperBrick Pool ${'poolAddress'} update failed`,
        error,
      )
      this.taskCounter.dec()
      return undefined
    }

    return currPools
  }

  async getPoolTokenPair(pool: Address) {
    const [token0, token1] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: pool,
          abi: HyperBrickPairABI,
          functionName: 'getTokenX',
        },
        {
          address: pool,
          abi: HyperBrickPairABI,
          functionName: 'getTokenY',
        },
      ],
    })
    return {
      token0,
      token1,
      address: pool,
      factory: this.factory.factory,
    }
  }

  getPoolsForTokens(_tokensUnique: Token[]): {
    prefetched: HyperBrickPoolCode[]
    fetching: Promise<HyperBrickPoolCode | undefined>[]
  } {
    const prefetched: HyperBrickPoolCode[] = []
    const fetching: Promise<HyperBrickPoolCode | undefined>[] = []

    return {
      prefetched,
      fetching,
    }
  }

  getPoolForTokenPair(t0: Token, t1: Token, binStep: number) {
    this.taskCounter.inc()
    const pairAddress = computeTraderJoeAddress(
      this.factory.factory,
      this.factory.pairImplementation,
      t0,
      t1,
      binStep,
    )
    if (this.fakePoolRecords.includes(getAddress(pairAddress))) {
      this.taskCounter.dec()
      return undefined
    }
    const pool = this.poolState.get(pairAddress)
    if (pool) {
      this.taskCounter.dec()
      return this.getPoolCode(pool)
    }

    const promise = this.client
      .readContract({
        address: this.obReader,
        abi: OBReaderAbi,
        functionName: 'getHyperBrickBinSnapshot',
        args: [pairAddress, this.factory.defaultBinThreshold],
      })
      .then(
        ([activeId, binStep, baseFactorBps, binsF, binsB]) => {
          const startTime = performance.now()

          const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
          const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
          const isValidPairX = this.validatePairBinReserves(binsB, [
            reserve0,
            reserve1,
          ])
          const isValidPairY = this.validatePairBinReserves(binsF, [
            reserve0,
            reserve1,
          ])

          const binsFMap = binsF.reduce((binMap: BinMap, currentBin) => {
            binMap[currentBin.id] = currentBin
            return binMap
          }, {})

          const binsBMap = binsB.reduce((binMap: BinMap, currentBin) => {
            binMap[currentBin.id] = currentBin
            return binMap
          }, {})

          const [token0, token1] = t0.sortsBefore(t1) ? [t0, t1] : [t1, t0]

          const poolState: HyperBrickPoolState = {
            address: pairAddress,
            token0: token0.toRToken,
            token1: token1.toRToken,
            reserve0,
            reserve1,
            activeId,
            binStep,
            baseFactorBps: BigInt(baseFactorBps),
            binsB: binsBMap,
            binsF: binsFMap,
            isValidPairX,
            isValidPairY,
          }
          const delay = Math.round(performance.now() - startTime)
          ++this.watchedPools
          logger.info(
            `HyperBrick Extractor: add pool ${pairAddress} ${t0.symbol}-${t1.symbol} (${delay}ms, request), watched pools total: ${this.watchedPools}/${this.poolState.size}`,
          )

          if (!this.cachePoolRecords.includes(getAddress(pairAddress))) {
            this.poolPermanentCache.add({
              address: pairAddress,
              token0: token0.address,
              token1: token1.address,
              factory: this.factory.factory,
              binFLen: binsF.length,
              binBLen: binsB.length,
            })
          }
          this.poolState.set(pairAddress, poolState)
          this.taskCounter.dec()
          return this.getPoolCode(poolState)
        },
        (error) => {
          this.fakePoolRecords.push(getAddress(pairAddress))
          this.fakePoolsCache.add({ address: getAddress(pairAddress) })

          logger.debug(error)
          this.taskCounter.dec()
          return undefined
        },
      )
    return promise
  }

  getCurrentPoolCodes(): HyperBrickPoolCode[] {
    const pools = this.poolState
      .values()
      .toArray()
      .filter((p) => p.isValidPairX || p.isValidPairY)
    return pools.map((p) => this.getPoolCode(p))
  }

  private getPoolCode(pool: HyperBrickPoolState) {
    return new HyperBrickPoolCode(
      new HyperBrickRPool(
        pool.address,
        this.factory.router,
        pool.token0,
        pool.token1,
        pool.reserve0,
        pool.reserve1,
        pool.activeId,
        pool.binStep,
        pool.baseFactorBps,
        pool.isValidPairX,
        pool.isValidPairY,
        pool.binsF,
        pool.binsB,
        this.factory.buyGasCost,
        this.factory.sellGasCost,
      ),
      this.factory.provider,
      this.factory.version,
    )
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    const poolCount = this.poolState.size
    const validPools = this.poolState
      .values()
      .toArray()
      .filter((p) => p.isValidPairX || p.isValidPairY).length
    const totalBins = this.poolState
      .values()
      .toArray()
      .reduce((sum, pool) => {
        return (
          sum + Object.keys(pool.binsF).length + Object.keys(pool.binsB).length
        )
      }, 0)

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      validPools,
      watchedPools: this.watchedPools,
      totalBins,
      cacheSize: null,
      fakePoolsCount: this.fakePoolRecords.length,
      currentTasks: this.taskCounter.counter,
    })
  }

  getDetailedMemoryAnalysis() {
    const pools = this.poolState.values().toArray()
    const poolsByStatus = {
      valid: pools.filter((p) => p.isValidPairX || p.isValidPairY).length,
      invalid: pools.filter((p) => !p.isValidPairX && !p.isValidPairY).length,
    }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolState.size,
      poolsByStatus,
      {
        watchedPools: this.watchedPools,
        totalBins: pools.reduce((sum, pool) => {
          return (
            sum +
            Object.keys(pool.binsF).length +
            Object.keys(pool.binsB).length
          )
        }, 0),
        cacheSize: null,
        fakePoolsCount: this.fakePoolRecords.length,
        currentTasks: this.taskCounter.counter,
        started: this.started,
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
