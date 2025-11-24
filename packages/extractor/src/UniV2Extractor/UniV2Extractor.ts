import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { uniswapV2PairAbi } from '@oogabooga/graph/abi'
import { OB_READER_ADDRESS } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { computeSushiSwapV2PoolAddress } from '@oogabooga/graph/pool'
import {
  type ChainLiquidityProviders,
  ConstantProductPoolCode,
  type PoolCode,
} from '@oogabooga/graph/router'
import { ConstantProductRPool, type RToken } from '@oogabooga/graph/tines'
import { type Address, decodeEventLog, type Log, type PublicClient } from 'viem'
import { Counter } from '../Counter.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { MultiCallAggregator } from '../MulticallAggregator.js'
import { OBReaderAbi } from '../OBReader.abi.js'
import { PermanentCache } from '../PermanentCache.js'
import { TokenManager } from '../TokenManager.js'
import { repeat } from '../Utils.js'
import {
  type PoolCacheRecord,
  type PoolState,
  type PoolStateValidPool,
  PoolStatus,
  type UniV2SupportedChainIds,
} from './types.js'
import {
  PinotEventsAbi,
  PinotPairAbi,
  UniV2EventsListenAbi,
  UniV2FactoryAbi,
} from './UniV2Events.js'

export interface FactoryV2 {
  address: Address
  provider: ChainLiquidityProviders<UniV2SupportedChainIds>
  fee: number
  initCodeHash: string
  buyGasCost: number
  sellGasCost: number
  settableFee?: boolean
}

export type PoolCacheFull = {
  address: Address
  token0: Token
  token1: Token
  factory: Address
}

function readyForRouting(status?: PoolStatus) {
  return status === PoolStatus.ValidPool || status === PoolStatus.UpdatingPool
}

export class UniV2Extractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager
  poolsMetadataMap: AddressMap<PoolCacheRecord> = new AddressMap()

  readonly factories: FactoryV2[]
  readonly factoryMap: Map<string, FactoryV2> = new Map()

  readonly poolMap: Map<string, PoolState> = new Map()
  readonly poolMapUpdated: Map<
    string,
    ConstantProductPoolCode<UniV2SupportedChainIds>
  > = new Map()

  readonly logFilter: LogFilter2
  readonly taskCounter: Counter
  readonly poolPermanentCache: PermanentCache<PoolCacheRecord>
  watchedPools = 0
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('UniswapV2')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factories: FactoryV2[],
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.factories = factories
    factories.forEach((f) => {
      this.factoryMap.set(f.address.toLowerCase(), f)
    })
    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `uniV2Tokens-${this.multiCallAggregator.chainId}`,
      )
    this.taskCounter = new Counter(() => {
      // do nothing
    })
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `uniV2Pools-${this.multiCallAggregator.chainId}`,
    )

    this.logFilter = logFilter

    logFilter.addFilter(UniV2EventsListenAbi, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        let eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const { args, eventName } = decodeEventLog({
            abi: UniV2EventsListenAbi,
            data: l.data,
            topics: l.topics,
          })
          const poolState = this.poolMap.get(l.address.toLowerCase())

          if (eventName === 'Sync') {
            const { reserve0, reserve1 } = args as {
              reserve0: bigint
              reserve1: bigint
            }
            if (!poolState || poolState.status === PoolStatus.NoPool) {
              ++eventUnknown
              if (reserve0 !== undefined && reserve1 !== undefined)
                this.addPoolByLog(l.address, reserve0, reserve1)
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
            if (reserve0 !== undefined && reserve1 !== undefined) {
              if (poolState.status === PoolStatus.AddingPool) {
                poolState.reserve0 = reserve0
                poolState.reserve1 = reserve1
              } else {
                poolState.poolCode.pool.updateReserves(reserve0, reserve1)
                poolState.status = PoolStatus.ValidPool
                this.poolMapUpdated.set(
                  l.address.toLowerCase(),
                  poolState.poolCode,
                )
              }
            }
            ++eventKnown
          }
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
        logger.extractorError('UniV2: Log collecting failed. Pools refetching')
        Array.from(this.poolMap.values()).forEach((pc) => {
          this.updatePoolState(pc)
        })
      }
    })

    logFilter.addFilter(PinotEventsAbi, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        let eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const { args, eventName } = decodeEventLog({
            abi: PinotEventsAbi,
            data: l.data,
            topics: l.topics,
          })
          const poolState = this.poolMap.get(l.address.toLowerCase())

          if (eventName === 'Fee') {
            const { newFee } = args
            if (!poolState || poolState.status === PoolStatus.NoPool) {
              ++eventUnknown
              return
            }
            if (poolState.status === PoolStatus.IgnorePool) {
              ++eventIgnore
              return
            }
            if (l.removed) {
              ++eventRemoved
              return
            }
            if (poolState.status === PoolStatus.ValidPool) {
              const feeInDecimal = Number(newFee) / 10000
              poolState.poolCode.pool.updateFee(feeInDecimal)
              logger.info(
                `UniV2: Fee updated for pool ${l.address}: ${feeInDecimal}`,
              )
            }
            ++eventKnown
          }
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
          `Block ${blockNumber} ${logs.length} Fee events (${eventInfo}), jobs: ${this.taskCounter.counter}`,
        )
      } else {
        logger.extractorError('UniV2: Fee log collecting failed')
      }
    })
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

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }

    const factories = this.factories
    const allPairsLens = await this.multiCallAggregator.client.multicall({
      allowFailure: false,
      contracts: factories.map(
        (f) =>
          ({
            address: f.address,
            abi: UniV2FactoryAbi,
            functionName: 'allPairsLength',
          }) as const,
      ),
    })

    const factoryLenMap = new Map<string, bigint>()
    factories.forEach((f, i) => {
      factoryLenMap.set(
        f.address.toLowerCase(),
        allPairsLens[i] as unknown as bigint,
      )
    })

    const RANGE_SIZE = 800n

    const rangeCalls: Array<{
      address: Address
      abi: typeof OBReaderAbi
      functionName: 'getUniswapV2PoolsByRange'
      args: readonly [Address, bigint, bigint]
    }> = []

    for (const f of factories) {
      const factoryAddr = f.address.toLowerCase()
      const totalLen = factoryLenMap.get(factoryAddr) ?? 0n
      if (totalLen === 0n) continue

      let from = 0n
      if (from > totalLen) from = 0n

      for (let i = from; i < totalLen; i += RANGE_SIZE) {
        const end = i + RANGE_SIZE > totalLen ? totalLen : i + RANGE_SIZE

        rangeCalls.push({
          address: OB_READER_ADDRESS[this.multiCallAggregator.chainId],
          abi: OBReaderAbi,
          functionName: 'getUniswapV2PoolsByRange',
          args: [f.address, i, end] as const,
        })
      }
    }

    const pairInfo = []
    if (rangeCalls.length > 0) {
      for (const page of rangeCalls) {
        const res = await this.multiCallAggregator.client.multicall({
          allowFailure: false,
          contracts: [page],
        })
        pairInfo.push(...res)
      }
    }

    const tokens = this.tokenManager.tokens.values().toArray()
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const poolCache: PoolCacheRecord[] = pairInfo.flatMap((p) => {
      return p[0].map((p) => ({
        address: p.poolAddress,
        factory: p.factory,
        token0: p.token0,
        token1: p.token1,
      }))
    })

    poolCache.forEach((p) => {
      this.poolsMetadataMap.set(p.address, p)
    })

    const validPoolsSet = this.getPrefetchedPoolsForTokenPairs(
      tokenPairs,
      cachedRecords,
    )

    const { fulfilledTruthyCount, fulfilledCount } =
      await this.addPoolsFromFactory(validPoolsSet)

    logger.info(
      `ExtractorV2 is ready, ${fulfilledTruthyCount}/${fulfilledCount} pools ready (${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  async addPoolsFromFactory(validPoolsSet: PoolCacheFull[]) {
    const batchSize = 250
    let fulfilledCount = 0
    let fulfilledTruthyCount = 0

    const promises = validPoolsSet.map(async (r) => {
      const token0 = r.token0
      const token1 = r.token1
      const factory = this.factoryMap.get(r.factory.toLowerCase())
      if (token0 && token1 && factory && r.address) {
        const startTime = performance.now()
        this.taskCounter.inc()
        try {
          const reserves = await this.multiCallAggregator.callValue(
            r.address,
            uniswapV2PairAbi,
            'getReserves',
          )
          const [reserve0, reserve1] = reserves as [bigint, bigint]
          this.addPoolWatching({
            address: r.address,
            token0,
            token1,
            reserve0,
            reserve1,
            factory,
            source: 'cache',
            addToCache: false,
            startTime,
          })
        } catch (e) {
          this.taskCounter.dec()
          logger.extractorError(
            `Ext2 pool ${r.address} reading from cache failed`,
            e,
          )
          return
        }
        this.taskCounter.dec()
      }
    })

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
        `ExtractorV2: fetched ${done}/${promises.length} pool states (batch ${Math.ceil(done / batchSize)})`,
      )
    }

    return { fulfilledCount, fulfilledTruthyCount }
  }

  private setPoolState(addr: string, poolState: PoolState) {
    const prevState = this.poolMap.get(addr)
    if (
      prevState !== undefined &&
      readyForRouting(prevState.status) &&
      !readyForRouting(poolState.status)
    ) {
      logger.extractorError(
        `Unexpected situation: pool status ${prevState.status} -> ${poolState.status}`,
      )
    }
    this.poolMap.set(addr, poolState)
    if (readyForRouting(poolState.status))
      this.poolMapUpdated.set(addr, (poolState as PoolStateValidPool).poolCode)
  }

  async updatePoolState(poolState: PoolState) {
    if (poolState.status !== PoolStatus.ValidPool) return
    this.taskCounter.inc()
    try {
      poolState.status = PoolStatus.UpdatingPool
      const pool = poolState.poolCode.pool
      const reserves = await this.multiCallAggregator.callValue(
        pool.address as Address,
        uniswapV2PairAbi,
        'getReserves',
      )
      if (poolState.status !== PoolStatus.UpdatingPool) {
        // during await pool state was updated - don't touch it
        this.taskCounter.dec()
        return
      }
      const [reserve0, reserve1] = reserves as [bigint, bigint]
      pool.updateReserves(reserve0, reserve1)
      poolState.status = PoolStatus.ValidPool
      this.poolMapUpdated.set(pool.address.toLowerCase(), poolState.poolCode)
    } catch (e) {
      logger.extractorError(
        `Ext2 pool ${poolState.poolCode.pool.address} update fail`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  getPoolsForTokens(tokensUnique: Token[]): {
    prefetched: ConstantProductPoolCode<UniV2SupportedChainIds>[]
    fetching: Promise<
      ConstantProductPoolCode<UniV2SupportedChainIds> | undefined
    >[]
  } {
    const prefetched: ConstantProductPoolCode<UniV2SupportedChainIds>[] = []
    const fetching: Promise<
      ConstantProductPoolCode<UniV2SupportedChainIds> | undefined
    >[] = []
    const tokenPairs = tokensUnique.flatMap((tokenA, i) =>
      tokensUnique
        .slice(i + 1)
        .map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    const cachedRecords = this.poolsMetadataMap.values().toArray()
    const validPools = this.getPrefetchedPoolsForTokenPairs(
      tokenPairs,
      cachedRecords,
    )

    validPools.forEach((p) => {
      const res = this.getPoolForTokenPair(
        this.factoryMap.get(p.factory.toLowerCase())!,
        p.token0,
        p.token1,
        p.address,
      )
      if (res instanceof Promise) fetching.push(res)
      else prefetched.push(res)
    })
    return {
      prefetched,
      fetching,
    }
  }

  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: ConstantProductPoolCode<UniV2SupportedChainIds>[]
    fetching: Promise<
      ConstantProductPoolCode<UniV2SupportedChainIds> | undefined
    >[]
  } {
    const prefetched: ConstantProductPoolCode<UniV2SupportedChainIds>[] = []
    const fetching: Promise<
      ConstantProductPoolCode<UniV2SupportedChainIds> | undefined
    >[] = []

    const cachedRecords = this.poolsMetadataMap.values().toArray()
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

        const res = this.getPoolForTokenPair(
          this.factoryMap.get(pool.factory)!,
          t0,
          t1,
          pool.address,
        )
        if (res instanceof Promise) fetching.push(res)
        else prefetched.push(res)
      }
    }
    return {
      prefetched,
      fetching,
    }
  }

  getPoolForTokenPair(
    factory: FactoryV2,
    t0: Token,
    t1: Token,
    addr: Address,
  ):
    | ConstantProductPoolCode<UniV2SupportedChainIds>
    | Promise<ConstantProductPoolCode<UniV2SupportedChainIds> | undefined> {
    const addrL = addr.toLowerCase()
    const poolState = this.poolMap.get(addrL)
    if (poolState) {
      if (readyForRouting(poolState.status))
        return (poolState as PoolStateValidPool).poolCode
    }
    const startTime = performance.now()
    this.taskCounter.inc()
    const promise = this.multiCallAggregator
      .callValue(addr, uniswapV2PairAbi, 'getReserves')
      .then(
        (reserves) => {
          this.taskCounter.dec()
          const poolState2 = this.poolMap.get(addrL)
          if (poolState2) {
            // pool was created
            if (readyForRouting(poolState2.status))
              return (poolState2 as PoolStateValidPool).poolCode
          }
          const [reserve0, reserve1] = reserves as [bigint, bigint]
          return this.addPoolWatching({
            address: addr,
            token0: t0,
            token1: t1,
            reserve0,
            reserve1,
            factory,
            source: 'request',
            addToCache: true,
            startTime,
          })
        },
        () => {
          this.setPoolState(addrL, { status: PoolStatus.NoPool })
          this.taskCounter.dec()
          return undefined
        },
      )
    return promise
  }

  async addPoolByLog(
    addr: Address,
    reserve0: bigint,
    reserve1: bigint,
    trustedFactory?: FactoryV2,
  ): Promise<ConstantProductPoolCode<UniV2SupportedChainIds> | undefined> {
    const addrL = addr.toLowerCase()
    const poolState = this.poolMap.get(addrL)
    if (poolState) {
      if (poolState.status === PoolStatus.AddingPool) {
        poolState.reserve0 = reserve0
        poolState.reserve1 = reserve1
      }
      return
    }
    this.setPoolState(addrL, {
      status: PoolStatus.AddingPool,
      reserve0,
      reserve1,
    })
    let factory
    let token0
    let token1
    this.taskCounter.inc()
    const startTime = performance.now()
    try {
      if (trustedFactory) factory = trustedFactory
      else {
        let factoryAddr = 'no factory'
        try {
          factoryAddr = await repeat(2, () =>
            this.multiCallAggregator.callValue(
              addr,
              uniswapV2PairAbi,
              'factory',
            ),
          )
        } catch (_e) {
          // just a contract with similar events as V2 pool but not v2 pool because has no factory
          // normal situation, lets add it to ignore pools and don't send any error
        }
        factory = this.factoryMap.get(
          (factoryAddr as string).toLowerCase() as Address,
        )
        if (!factory) {
          this.setPoolState(addrL, { status: PoolStatus.IgnorePool })
          logger.debug(`other factory pool ${addr}`)
          this.taskCounter.dec()
          return
        }
      }
      const [token0Addr, token1Addr] = await repeat(2, () => {
        return Promise.all([
          this.multiCallAggregator.callValue(addr, uniswapV2PairAbi, 'token0'),
          this.multiCallAggregator.callValue(addr, uniswapV2PairAbi, 'token1'),
        ])
      })
      const tokens = await Promise.all([
        this.tokenManager.findToken(token0Addr as Address),
        this.tokenManager.findToken(token1Addr as Address),
      ])
      token0 = tokens[0]
      token1 = tokens[1]
    } catch (e) {
      this.taskCounter.dec()
      logger.extractorError(`Ext2 add pool ${addr} by log failed`, e)
      return
    }
    this.taskCounter.dec()
    const poolState2 = this.poolMap.get(addrL)
    if (!poolState2 || poolState2.status !== PoolStatus.AddingPool) return // pool status changed

    if (!token0 || !token1) {
      this.setPoolState(addrL, { status: PoolStatus.IgnorePool })
      this.consoleLog(`ignore pool ${addr} (adding error)`)
      return
    }
    if (!trustedFactory) {
      const expectedPoolAddress = this.computeV2Address(
        factory as FactoryV2,
        token0,
        token1,
      )
      if (expectedPoolAddress.toLowerCase() !== addrL) {
        this.setPoolState(addrL, { status: PoolStatus.IgnorePool })
        this.consoleLog(`fake pool ${addr}`)
        return
      }
      addr = expectedPoolAddress // in case if addr is lower case
    }

    return this.addPoolWatching({
      address: addr,
      token0,
      token1,
      reserve0: poolState2.reserve0,
      reserve1: poolState2.reserve1,
      factory,
      source: 'logs',
      addToCache: true,
      startTime,
    })
  }

  async addPoolWatching(args: {
    address: Address
    token0: Token
    token1: Token
    reserve0: bigint
    reserve1: bigint
    factory: FactoryV2
    source: string
    addToCache: boolean
    startTime?: number
  }) {
    const [t0, t1] = args.token0.sortsBefore(args.token1)
      ? [args.token0, args.token1]
      : [args.token1, args.token0]

    const startTime =
      args.startTime === undefined ? performance.now() : args.startTime
    if (args.factory === undefined) {
      logger.error('Univ2: Factory is undefined', undefined, { args })
    }

    let actualFee = args.factory.fee
    if (args.factory.settableFee) {
      try {
        const feeBP = await this.multiCallAggregator.callValue(
          args.address,
          PinotPairAbi,
          'feeBP',
        )
        actualFee = Number(feeBP) / 10000
        logger.info(
          `UniV2: Queried fee for pool ${args.address}: ${actualFee} (${feeBP} BP)`,
        )
      } catch (e) {
        logger.extractorError(
          `UniV2: Failed to query fee for pool ${args.address}, using default ${actualFee}`,
          e,
        )
      }
    }

    const pool = new ConstantProductRPool(
      args.address,
      t0.toRToken,
      t1.toRToken,
      actualFee,
      args.reserve0,
      args.reserve1,
      args.factory.buyGasCost,
      args.factory.sellGasCost,
    )
    const poolState: PoolState = {
      status: PoolStatus.ValidPool,
      poolCode: new ConstantProductPoolCode<UniV2SupportedChainIds>(
        pool,
        args.factory.provider,
      ),
    }
    this.setPoolState(args.address.toLowerCase(), poolState)
    if (args.addToCache)
      this.poolPermanentCache.add({
        address: args.address,
        token0: t0.address as Address,
        token1: t1.address as Address,
        factory: args.factory.address,
      })
    const delay = Math.round(performance.now() - startTime)
    ++this.watchedPools
    if (args.source !== 'cache')
      this.consoleLog(
        `add pool ${args.address} ${t0.symbol}-${t1.symbol} (${delay}ms, ${args.source}), watched pools total: ${this.watchedPools}/${this.poolMap.size}`,
      )
    return poolState.poolCode
  }

  getCurrentPoolCodes(): PoolCode[] {
    const pools = Array.from(this.poolMap.values()).filter((p) =>
      readyForRouting(p.status),
    ) as PoolStateValidPool[]
    return pools.map((p) => p.poolCode)
  }

  // side effect: updated pools list is cleared
  getUpdatedPoolCodes(): PoolCode[] {
    const pools = Array.from(this.poolMapUpdated.values())
    this.poolMapUpdated.clear()
    return pools
  }

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) ?? 0
      tokenMap.set(token as Token, num + 1)
    }
    Array.from(this.poolMap.values()).forEach((p) => {
      if (readyForRouting(p.status)) {
        add((p as PoolStateValidPool).poolCode.pool.token0)
        add((p as PoolStateValidPool).poolCode.pool.token1)
      }
    })
  }

  readonly addressCache: Map<string, Address> = new Map()
  computeV2Address(factory: FactoryV2, tokenA: Token, tokenB: Token): Address {
    const key = `${tokenA.address}${tokenB.address}${factory.address}`
    const cached = this.addressCache.get(key)
    if (cached) return cached
    const addr = computeSushiSwapV2PoolAddress({
      factoryAddress: factory.address,
      tokenA,
      tokenB,
      initCodeHashManualOverride: factory.initCodeHash,
    }) as Address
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
    logger.extractorInfo(`V2 ${log}`)
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      watchedPools: this.watchedPools,
      poolMapUpdatedCount: this.poolMapUpdated.size,
    })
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
      this.poolMap.size,
      poolsByStatus,
      {
        poolMapUpdatedCount: this.poolMapUpdated.size,
        watchedPools: this.watchedPools,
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
