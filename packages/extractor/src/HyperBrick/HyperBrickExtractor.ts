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
  readonly factories: FactoryHyperBrick[]
  readonly factoryMap: Map<string, FactoryHyperBrick> = new Map()
  readonly taskCounter: Counter
  readonly obReader: Address
  private readonly memoryProfiler = new MemoryProfiler('HyperBrickExtractor')

  readonly poolState: AddressMap<HyperBrickPoolState> = new AddressMap()
  readonly poolRPoolCache: AddressMap<HyperBrickRPool> = new AddressMap()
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
    factories: FactoryHyperBrick[],
    cacheDir: string,
    obReader: Address,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.obReader = obReader
    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factories = factories

    factories.forEach((f) => {
      this.factoryMap.set(f.factory.toLowerCase(), f)
    })

    this.taskCounter = new Counter(() => {
      // do nothing
    })

    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `HyperBrick-Pools-V2-${this.client.chain?.id}`,
    )
    this.fakePoolsCache = new PermanentCache(
      cacheDir,
      `HyperBrick-fake-pools-V2-${this.client.chain?.id}`,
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

  private getFactoryForAddress(
    address: Address,
  ): FactoryHyperBrick | undefined {
    return this.factoryMap.get(address.toLowerCase())
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('HyperBrick Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    // Check if log address is from any of our factories
    const factory = this.getFactoryForAddress(log.address)
    if (!factory) return 'eventIgnore'

    const poolTracker = this.poolState.get(log.address)
    if (!poolTracker) return 'eventIgnore'

    if (poolTracker) {
      if (log.removed) {
        this.fetchPoolState([
          {
            address: poolTracker.address,
            token0: poolTracker.token0,
            token1: poolTracker.token1,
            factory: poolTracker.factory,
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
            // Immediately mark pool as stale to prevent using outdated data
            poolTracker.isStale = true
            this.fetchPoolState(
              [
                {
                  address: poolTracker.address,
                  token0: poolTracker.token0,
                  token1: poolTracker.token1,
                  factory: poolTracker.factory,
                },
              ],
              false,
            )
          }
        }
        return 'eventKnown'
      }
    }

    if (factory) {
      const { args, eventName } = decodeEventLog({
        abi: hyperBrickFactoryAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'LBPairCreated': {
          this.addOrUpdatePool(
            args.LBPair,
            factory.factory,
            args.tokenX,
            args.tokenY,
            true,
          )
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

    // Group vaults by factory for correct defaultBinThreshold
    const vaultsByFactory = new Map<string, HyperBrickPoolState[]>()
    for (const vault of allVaults) {
      const key = vault.factory.toLowerCase()
      const existing = vaultsByFactory.get(key) || []
      existing.push(vault)
      vaultsByFactory.set(key, existing)
    }

    for (const [factoryAddr, vaults] of vaultsByFactory) {
      const factory = this.factoryMap.get(factoryAddr)
      if (!factory) continue

      const { blockNumber, results: updatedBins } = await multicallWithBlock(
        this.client,
        {
          contracts: vaults.map(
            (pair) =>
              ({
                address: this.obReader,
                abi: OBReaderAbi,
                functionName: 'getHyperBrickBinSnapshot',
                args: [pair.address, factory.defaultBinThreshold],
              }) as const,
          ),
          allowFailure: false,
        },
      )

      if (this.latestBlock >= blockNumber) {
        logger.info(`HyperBrickExt: outdated block ${blockNumber}`)
        continue
      }

      for (const [
        vaultState,
        [activeId, binStep, baseFactorBps, binsF, binsB],
      ] of _.zip(vaults, updatedBins)) {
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
          vault.lastUpdatedBlock = blockNumber
          vault.isStale = false

          this.taskCounter.dec()
          this.poolState.set(vaultAsset, vault)
        }
      }
      this.latestBlock = blockNumber
    }
  }

  async getAllPairAddresses(
    factory: FactoryHyperBrick,
    startIndex: number,
    endIndex: number,
  ) {
    const poolAddresses = await this.client.multicall({
      allowFailure: false,
      contracts: Array.from(
        { length: Math.max(0, endIndex - startIndex) },
        (_, i) => startIndex + i,
      ).map(
        (idx) =>
          ({
            address: factory.factory,
            abi: hyperBrickFactoryAbi,
            functionName: 'getLBPairAtIndex',
            args: [BigInt(idx)],
          }) as const,
      ),
    })

    const poolStates = await Promise.all(
      poolAddresses.map((poolAddress) => {
        return this.getPoolTokenPair(poolAddress, factory.factory)
      }),
    )
    return poolStates
  }

  async addPoolsFromFactory(startTime: number) {
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    let poolCache: Omit<HyperBrickPoolCacheRecord, 'binBLen' | 'binFLen'>[] =
      cachedRecords

    // Fetch pools from all factories
    for (const factory of this.factories) {
      const allPairsLength = await this.client.readContract({
        address: factory.factory,
        abi: hyperBrickFactoryAbi,
        functionName: 'getNumberOfLBPairs',
      })

      // Count cached records for this factory
      const cachedForFactory = cachedRecords.filter(
        (r) => r.factory.toLowerCase() === factory.factory.toLowerCase(),
      )

      if (cachedForFactory.length < Number(allPairsLength)) {
        const newPools = await this.getAllPairAddresses(
          factory,
          cachedForFactory.length,
          Number(allPairsLength),
        )
        poolCache = [...poolCache, ...newPools]
      }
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

        return [
          { address: pair.address, token0, token1, factory: pair.factory },
        ]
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
    factoryAddr: Address,
    _token0?: Address,
    _token1?: Address,
    addToCache = false,
  ): Promise<void> {
    let token0: Token | undefined
    let token1: Token | undefined

    this.taskCounter.inc()

    // Get factory from address or look it up from the pool
    let factory = this.factoryMap.get(factoryAddr.toLowerCase())
    if (!factory) {
      const poolFactory = await this.client.readContract({
        address: pool,
        abi: HyperBrickPairABI,
        functionName: 'getFactory',
      })
      factory = this.factoryMap.get(poolFactory.toLowerCase())
      if (!factory) {
        this.taskCounter.dec()
        return
      }
    }

    if (_token0 && _token1) {
      token0 = this.tokenManager.getKnownToken(_token0)
      token1 = this.tokenManager.getKnownToken(_token1)
    } else {
      const { token0: t0, token1: t1 } = await this.getPoolTokenPair(
        pool,
        factory.factory,
      )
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
        [
          {
            address: pool,
            token0: token0.toRToken,
            token1: token1.toRToken,
            factory: factory.factory,
          },
        ],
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
      factory: Address
    }[],
    addToCache = false,
  ) {
    this.taskCounter.inc()
    const currPools: HyperBrickPoolState[] = []

    try {
      // Group pools by factory for correct defaultBinThreshold
      const poolsByFactory = new Map<
        string,
        { token0: RToken; token1: RToken; address: Address; factory: Address }[]
      >()
      for (const pool of pools) {
        const key = pool.factory.toLowerCase()
        const existing = poolsByFactory.get(key) || []
        existing.push(pool)
        poolsByFactory.set(key, existing)
      }

      for (const [factoryAddr, factoryPools] of poolsByFactory) {
        const factory = this.factoryMap.get(factoryAddr)
        if (!factory) continue

        const { results } = await multicallWithBlock(this.client, {
          allowFailure: false,
          contracts: factoryPools.map(
            (p) =>
              ({
                address: this.obReader,
                abi: OBReaderAbi,
                functionName: 'getHyperBrickBinSnapshot',
                args: [p.address, factory.defaultBinThreshold],
              }) as const,
          ),
        })

        for (const [
          { address: poolAddress, token0, token1, factory: poolFactory },
          [activeId, binStep, baseFactorBps, binsF, binsB],
        ] of _.zip(factoryPools, results)) {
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
            factory: poolFactory,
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
            lastUpdatedBlock: this.latestBlock,
            isStale: false,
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
              factory: poolFactory,
              binFLen: binsF.length,
              binBLen: binsB.length,
            })
          }

          this.poolState.set(poolAddress, poolState)
          currPools.push(poolState)
        }
      }
      this.taskCounter.dec()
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

  async getPoolTokenPair(pool: Address, factoryAddr: Address) {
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
      factory: factoryAddr,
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

  getPoolForTokenPair(
    t0: Token,
    t1: Token,
    binStep: number,
  ): HyperBrickPoolCode | Promise<HyperBrickPoolCode | undefined> | undefined {
    // Try all factories to find the pool
    for (const factory of this.factories) {
      this.taskCounter.inc()
      const pairAddress = computeTraderJoeAddress(
        factory.factory,
        factory.pairImplementation,
        t0,
        t1,
        binStep,
      )
      if (this.fakePoolRecords.includes(getAddress(pairAddress))) {
        this.taskCounter.dec()
        continue
      }
      const pool = this.poolState.get(pairAddress)
      if (pool) {
        this.taskCounter.dec()
        return this.getPoolCode(pool)
      }
      this.taskCounter.dec()
    }

    // Pool not found in any factory, try to fetch from first factory that could have it
    for (const factory of this.factories) {
      if (!factory.binSteps.includes(binStep)) continue

      this.taskCounter.inc()
      const pairAddress = computeTraderJoeAddress(
        factory.factory,
        factory.pairImplementation,
        t0,
        t1,
        binStep,
      )

      if (this.fakePoolRecords.includes(getAddress(pairAddress))) {
        this.taskCounter.dec()
        continue
      }

      const promise = this.client
        .readContract({
          address: this.obReader,
          abi: OBReaderAbi,
          functionName: 'getHyperBrickBinSnapshot',
          args: [pairAddress, factory.defaultBinThreshold],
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
              factory: factory.factory,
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
              lastUpdatedBlock: this.latestBlock,
              isStale: false,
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
                factory: factory.factory,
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

    return undefined
  }

  getCurrentPoolCodes(): HyperBrickPoolCode[] {
    const pools = this.poolState
      .values()
      .toArray()
      .filter((p) => p.isValidPairX || p.isValidPairY)
    return pools.map((p) => this.getPoolCode(p))
  }

  private getPoolCode(pool: HyperBrickPoolState) {
    const factory = this.factoryMap.get(pool.factory.toLowerCase())
    if (!factory) {
      throw new Error(`Factory not found for pool ${pool.address}`)
    }

    let rpool = this.poolRPoolCache.get(pool.address)

    if (rpool) {
      if (!pool.isStale) {
        rpool.updateBinState(
          pool.activeId,
          pool.binsF,
          pool.binsB,
          pool.reserve0,
          pool.reserve1,
          pool.isValidPairX,
          pool.isValidPairY,
        )
      } else {
        logger.debug?.(
          { poolAddress: pool.address },
          'HyperBrickExtractor: skipped updateBinState for stale pool',
        )
      }
    } else {
      rpool = new HyperBrickRPool(
        pool.address,
        factory.router,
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
        factory.buyGasCost,
        factory.sellGasCost,
      )
      this.poolRPoolCache.set(pool.address, rpool)
    }

    return new HyperBrickPoolCode(rpool, factory.provider, factory.version)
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
      factoryCount: this.factories.length,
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
        factoryCount: this.factories.length,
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
