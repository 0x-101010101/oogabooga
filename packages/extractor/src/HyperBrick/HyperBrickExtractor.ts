import { AddressMap, multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { HyperBrickPoolCode, type Token } from '@oogabooga/graph'
import {
  type BinMap,
  HyperBrickRPool,
  type RToken,
} from '@oogabooga/graph/tines'
import type { EventType } from 'src/Bex/types.js'
import { OBReaderAbi } from 'src/OBReader.abi.js'
import {
  type Address,
  decodeEventLog,
  getAddress,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { LogFilter2 } from '../LogFilter2.js'
import { PermanentCache } from '../PermanentCache.js'
import type { TokenManager } from '../TokenManager.js'
import { hyperBrickFactoryAbi } from './abi/HyperBrickFactory.abi.js'
import { HyperBrickPairABI } from './abi/HyperBrickPair.abi.js'
import { HyperBrickFiEventsAbi } from './HyperBrickEvents.js'
import type {
  FactoryHyperBrick,
  HyperBrickPoolCacheRecord,
  HyperBrickPoolState,
} from './types.js'
import { computeTraderJoeAddress } from './util.js'

export class HyperBrickExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly poolPermanentCache: PermanentCache<HyperBrickPoolCacheRecord>
  readonly fakePoolsCache: PermanentCache<{ address: Address }>
  readonly logFilter: LogFilter2
  readonly factory: FactoryHyperBrick
  readonly poolState: AddressMap<HyperBrickPoolState> = new AddressMap()
  fakePoolRecords: Address[] = []
  cachePoolRecords: Address[] = []
  readonly obReader: Address
  latestBlock = 0n

  public watchedPools = 0
  public started = false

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

    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `HyperBrick-Pools-V1-${this.client.chain?.id}`,
    )
    this.fakePoolsCache = new PermanentCache(
      cacheDir,
      `HyperBrick-fake-pools-V1-${this.client.chain?.id}`,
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
        `HyperBrick Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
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

    const poolTracker = this.poolState.get(log.address)
    if (!poolTracker) {
      this.addOrUpdatePool(log.address, undefined, undefined, true)
      return 'eventIgnore'
    }

    if (poolTracker && log.removed) {
      this.fetchPoolState(
        poolTracker.address,
        poolTracker.token0,
        poolTracker.token1,
        false,
      )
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
            poolTracker.address,
            poolTracker.token0,
            poolTracker.token1,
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
              args: [pair.address, BigInt(100)],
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
        const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
        const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
        const isValidPair = this.validatePairBinReserves(binsF, [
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
        vault.isValidPair = isValidPair
        vault.baseFactorBps = BigInt(baseFactorBps)
        this.poolState.set(vaultAsset, vault)
      }
    }
    this.latestBlock = blockNumber
  }

  async addPoolsFromFactory(startTime: number) {
    const poolCache = await this.poolPermanentCache.getAllRecords()
    const poolStates = poolCache.flatMap((pair) => {
      const token0 = this.tokenManager.getKnownToken(pair.token0)
      const token1 = this.tokenManager.getKnownToken(pair.token1)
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
      return { ...pair, token0: token0.toRToken, token1: token1.toRToken }
    })

    const promises = poolStates
      .map((p) => this.fetchPoolState(p.address, p.token0, p.token1, false))
      .filter((w) => w !== undefined)

    Promise.allSettled(promises).then((promises) => {
      let failed = 0
      promises.forEach((p) => {
        if (p.status === 'rejected') ++failed
      })
      this.started = true
      logger.info(
        `HyperBrick Extractor is ready, ${failed}/${
          promises.length
        } pools failed (${Math.round(performance.now() - startTime)}ms)`,
      )
      if (failed > 0) {
        logger.extractorError(
          `${failed}/${promises.length} pools load failed during ExtractorV3 starting`,
        )
      }
    })
    logger.info(`${poolStates.length} pools were taken from cache`)
  }

  async addOrUpdatePool(
    pool: Address,
    _token0?: Address,
    _token1?: Address,
    addToCache = false,
  ): Promise<void> {
    let token0: Token | undefined
    let token1: Token | undefined

    const factory = await this.client.readContract({
      address: pool,
      abi: HyperBrickPairABI,
      functionName: 'getFactory',
    })

    if (!isAddressEqual(factory, this.factory.factory)) {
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
      this.tokenManager.findToken(_token0)
      throw new Error(
        `Failed to initialize token0 for pool: ${pool} ${_token0}`,
      )
    }

    if (!token1) {
      this.tokenManager.findToken(_token1)
      throw new Error(
        `Failed to initialize token1 for pool: ${pool} ${_token1}`,
      )
    }

    try {
      await this.fetchPoolState(
        pool,
        token0.toRToken,
        token1.toRToken,
        addToCache,
      )
      ++this.watchedPools
    } catch (e) {
      logger.extractorError(`Ext2 pool ${pool} reading from cache failed`, e)
      return
    }
  }

  private validatePairBinReserves(
    bin: readonly {
      id: number
      reserveX: bigint
      reserveY: bigint
      priceQ128x128: bigint
      nextForY: number
      nextForX: number
    }[],
    reserves: [bigint, bigint],
  ) {
    if (reserves[0] === 0n && reserves[1] === 0n) return false
    if (bin[0].reserveX === 0n && bin[0].reserveY === 0n) {
      return false
    }
    return true
  }

  async fetchPoolState(
    poolAddress: Address,
    token0: RToken,
    token1: RToken,
    addToCache = false,
  ) {
    const poolExists = this.poolState.get(poolAddress)
    if (poolExists) return poolExists

    try {
      const [activeId, binStep, baseFactorBps, binsF, binsB] =
        await this.client.readContract({
          address: this.obReader,
          abi: OBReaderAbi,
          functionName: 'getHyperBrickBinSnapshot',
          args: [poolAddress, BigInt(100)],
        })

      const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
      const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
      const isValidPair = this.validatePairBinReserves(binsF, [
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
        isValidPair,
      }

      if (addToCache) {
        this.poolPermanentCache.add({
          address: poolAddress,
          token0: token0.address,
          token1: token0.address,
          factory: this.factory.factory,
          binFLen: binsF.length,
          binBLen: binsB.length,
        })
      }

      this.poolState.set(poolAddress, poolState)
      return poolState
    } catch (error) {
      logger.extractorError(
        `HyperBrick Pool ${poolAddress} update failed`,
        error,
      )
      return undefined
    }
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

  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: HyperBrickPoolCode[]
    fetching: Promise<HyperBrickPoolCode | undefined>[]
  } {
    const prefetched: HyperBrickPoolCode[] = []
    const fetching: Promise<HyperBrickPoolCode | undefined>[] = []

    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address)
      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]
        for (const binStep of this.factory.binSteps) {
          const poolCode = this.getPoolForTokenPair(t0, t1, binStep)
          if (poolCode instanceof Promise) fetching.push(poolCode)
          else if (poolCode !== undefined) prefetched.push(poolCode)
        }
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getPoolsForTokens(tokensUnique: Token[]): {
    prefetched: HyperBrickPoolCode[]
    fetching: Promise<HyperBrickPoolCode | undefined>[]
  } {
    const prefetched: HyperBrickPoolCode[] = []
    const fetching: Promise<HyperBrickPoolCode | undefined>[] = []

    for (let i = 0; i < tokensUnique.length; ++i) {
      const t0 = tokensUnique[i]
      this.tokenManager.findToken(t0.address)
      for (let j = i + 1; j < tokensUnique.length; ++j) {
        const t1 = tokensUnique[j]
        for (const binStep of this.factory.binSteps) {
          const poolCode = this.getPoolForTokenPair(t0, t1, binStep)
          if (poolCode instanceof Promise) fetching.push(poolCode)
          else if (poolCode !== undefined) prefetched.push(poolCode)
        }
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getPoolForTokenPair(t0: Token, t1: Token, binStep: number) {
    const pairAddress = computeTraderJoeAddress(
      this.factory.factory,
      this.factory.pairImplementation,
      t0,
      t1,
      binStep,
    )
    if (this.fakePoolRecords.includes(getAddress(pairAddress))) {
      return undefined
    }
    const pool = this.poolState.get(pairAddress)
    if (pool) return this.getPoolCode(pool)

    const promise = this.client
      .readContract({
        address: this.obReader,
        abi: OBReaderAbi,
        functionName: 'getHyperBrickBinSnapshot',
        args: [pairAddress, BigInt(100)],
      })
      .then(
        ([activeId, binStep, baseFactorBps, binsF, binsB]) => {
          const startTime = performance.now()

          const reserve0 = binsB.reduce((acc, b) => acc + b.reserveX, 0n)
          const reserve1 = binsF.reduce((acc, b) => acc + b.reserveY, 0n)
          const isValidPair = this.validatePairBinReserves(binsF, [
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
            isValidPair,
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
              token1: token0.address,
              factory: this.factory.factory,
              binFLen: binsF.length,
              binBLen: binsB.length,
            })
          }
          this.poolState.set(pairAddress, poolState)
          return this.getPoolCode(poolState)
        },
        (error) => {
          this.fakePoolRecords.push(getAddress(pairAddress))
          this.fakePoolsCache.add({ address: getAddress(pairAddress) })
          logger.debug(error)
          return undefined
        },
      )
    return promise
  }

  getCurrentPoolCodes(): HyperBrickPoolCode[] {
    const pools = Array.from(this.poolState.values()).filter(
      (p) => p.isValidPair,
    )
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
        pool.binsF,
        pool.binsB,
      ),
    )
  }

  isStarted() {
    return this.started
  }
}
