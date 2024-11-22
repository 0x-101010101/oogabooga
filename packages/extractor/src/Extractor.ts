import path from 'node:path'

import { logger } from '@oogabooga/core/logger'
import type { Token } from 'sushi/currency'
import {
  type BalancerV2ComposableStablePoolCode,
  type BalancerV2WeightedPoolCode,
  type BeradromePoolCode,
  type BeradromeRedeemPoolCode,
  type BerpPoolCode,
  type BexCrocSwapPoolCode,
  type HoneySwapPoolCode,
  type MarginalPoolCode,
  PoolCode,
} from 'sushi/router'
import type { Address, PublicClient } from 'viem'
import { AlgebraExtractor, type FactoryAlgebra } from './AlgebraExtractor.js'
import {
  AlgebraPoolWatcher,
  AlgebraPoolWatcherStatus,
} from './AlgebraPoolWatcher.js'
import { BalancerV2ExtractorComposableStablePool } from './BalancerV2/BalancerV2ExtractorComposableStablePool.js'
import { BalancerV2ExtractorWeightedPool } from './BalancerV2/BalancerV2ExtractorWeightedPool.js'
import type { FactoryBalancerV2 } from './BalancerV2/types.js'
import {
  BeradromeExtractor,
  type FactoryBeradrome,
} from './BeradromeExtractor.js'
import { BerpExtractor, type FactoryBerp } from './BerpExtractor.js'
import { BexExtractor, type FactoryBex } from './Bex'
import {
  type FactoryHoneySwap,
  HoneySwapExtractor,
} from './HoneySwap/HoneySwapExtractor.js'
import { type FactoryIzumi, IzumiExtractor } from './IzumiExtractor.js'
import { IzumiPoolWatcherStatus, IzumiWatcher } from './IzumiWatcher.js'
import { LogFilter2, LogFilterType } from './LogFilter2.js'
import { type FactoryMarginal, MarginalExtractor } from './Marginal'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { TokenManager } from './TokenManager.js'
import { type FactoryV2, UniV2Extractor } from './UniV2Extractor.js'
import { type FactoryV3, UniV3Extractor } from './UniV3Extractor.js'
import { UniV3PoolWatcher, UniV3PoolWatcherStatus } from './UniV3PoolWatcher.js'

const DEFAULT_RPC_MAX_CALLS_IN_ONE_BATCH = 1000

const delay = async (ms: number) => new Promise((res) => setTimeout(res, ms))

export type ExtractorConfig = {
  client: PublicClient
  factoriesV2?: FactoryV2[]
  factoriesV3?: FactoryV3[]
  factoriesBerp?: FactoryBerp[]
  factoriesAlgebra?: FactoryAlgebra[]
  factoriesIzumi?: FactoryIzumi[]
  // tickHelperContractIzumi: Address
  poolsBeradrome?: FactoryBeradrome[]
  factoriesBex?: FactoryBex[]
  factoryHoneySwap?: FactoryHoneySwap
  factoryMarginal?: FactoryMarginal
  factoriesComposableStableBalancerV2?: FactoryBalancerV2[]
  factoriesWeightedBalancerV2?: FactoryBalancerV2[]
  tickHelperContractV3: Address
  tickHelperContractAlgebra: Address
  cacheDir: string
  logType?: LogFilterType
  logDepth: number
  logging?: boolean
  maxCallsInOneBatch?: number
  maxBatchesSimultaniously?: number
  debug?: boolean
} & Record<string, any>

// TODO: cache for not-existed pools?
// TODO: to fill address cache from pool cache

// Usage recomendation:
//  - getPoolCodesForTokens/getPoolCodesForTokensAsync consumes much processor resources for new token sets -
//    about 50ms. Some quantity of routing requests can be processed on the same process as Extractor
//    But for significant loading it is better to deploy Extractor on a separate server
//    and have several servers for routing. Extractor server can provide all pools by getCurrentPoolCodes()
//  - direct logs (std output) to console
//  - direct warnings (std error) to a file
export class Extractor {
  client: PublicClient
  extractorV2?: UniV2Extractor
  extractorV3?: UniV3Extractor
  extractorAlg?: AlgebraExtractor
  extractorIz?: IzumiExtractor
  extractorBeradrome?: BeradromeExtractor
  extractorBerp?: BerpExtractor
  extractorBex?: BexExtractor
  extractorHoneySwap?: HoneySwapExtractor
  extractorMarginal?: MarginalExtractor
  extractorComposableStableBalancerV2?: BalancerV2ExtractorComposableStablePool
  extractorWeightedBalancerV2?: BalancerV2ExtractorWeightedPool
  multiCallAggregator: MultiCallAggregator
  tokenManager: TokenManager
  requestedPairs: Map<string, Set<string>> = new Map()
  readonly logFilter: LogFilter2
  cacheDir: string
  logging?: boolean
  requestStartedNum = 0
  requestFinishedNum = 0
  requestFailedNum = 0
  debug?: boolean
  config: ExtractorConfig

  /// @param client
  /// @param factoriesV2 list of supported V2 factories
  /// @param factoriesV3 list of supported V3 factories
  /// @param tickHelperContract address of helper contract for pool's ticks download
  /// @param cacheDir directory for cache
  //                  IMPORTANT: Use different cacheDir for Extractors with the same chainId
  /// @param logDepth the depth of logs to keep in memory for reorgs
  /// @param logging to write logs in console or not
  constructor(args: ExtractorConfig) {
    this.config = args
    this.cacheDir = args.cacheDir
    this.logging = Boolean(args.logging)
    this.debug = Boolean(args.debug)
    this.client = args.client
    this.multiCallAggregator = new MultiCallAggregator(
      args.client,
      args.maxCallsInOneBatch ?? DEFAULT_RPC_MAX_CALLS_IN_ONE_BATCH,
      args.maxBatchesSimultaniously ?? 0,
    )
    this.tokenManager = new TokenManager(
      this.multiCallAggregator,
      args.cacheDir,
      `tokens-${this.multiCallAggregator.chainId}`,
    )
    this.logFilter = new LogFilter2(
      this.client,
      args.logDepth,
      args.logType ?? LogFilterType.OneCall,
      args.logging,
    )
    if (args.factoriesV2 && args.factoriesV2.length > 0)
      this.extractorV2 = new UniV2Extractor(
        this.client,
        args.factoriesV2,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesV3 && args.factoriesV3.length > 0)
      this.extractorV3 = new UniV3Extractor(
        this.client,
        args.tickHelperContractV3,
        args.factoriesV3,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesAlgebra && args.factoriesAlgebra.length > 0)
      this.extractorAlg = new AlgebraExtractor(
        this.client,
        args.tickHelperContractAlgebra,
        args.factoriesAlgebra,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesIzumi && args.factoriesIzumi.length > 0)
      this.extractorIz = new IzumiExtractor(
        this.client,
        // args.tickHelperContractIzumi,
        args.factoriesIzumi,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )

    if (args.poolsBeradrome && args.poolsBeradrome.length > 0)
      this.extractorBeradrome = new BeradromeExtractor(
        this.client,
        args.poolsBeradrome,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesBex && args.factoriesBex.length > 0)
      this.extractorBex = new BexExtractor(
        this.client,
        args.factoriesBex,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesBerp && args.factoriesBerp.length > 0) {
      this.extractorBerp = new BerpExtractor(
        this.client,
        args.factoriesBerp,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryHoneySwap) {
      this.extractorHoneySwap = new HoneySwapExtractor(
        this.client,
        args.factoryHoneySwap,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryMarginal) {
      this.extractorMarginal = new MarginalExtractor(
        this.client,
        args.factoryMarginal,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoriesComposableStableBalancerV2) {
      this.extractorComposableStableBalancerV2 =
        new BalancerV2ExtractorComposableStablePool(
          this.client,
          args.factoriesComposableStableBalancerV2,
          args.cacheDir,
          this.logFilter,
          this.multiCallAggregator,
          this.tokenManager,
        )
    }
    if (args.factoriesWeightedBalancerV2) {
      this.extractorWeightedBalancerV2 = new BalancerV2ExtractorWeightedPool(
        this.client,
        args.factoriesWeightedBalancerV2,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
  }

  /// @param tokensBaseSet Prefetch all pools between these tokens
  /// @param tokensAdditionalSet Prefetch all pools between tokensBaseSet and tokensAdditionalSet
  async start(tokensBaseSet: Token[] = [], tokensAdditionalSet: Token[] = []) {
    this.logFilter.start()
    this.tokenManager.addTokens([...tokensBaseSet, ...tokensAdditionalSet])
    await Promise.all(
      [
        this.extractorV2?.start(),
        this.extractorV3?.start(),
        this.extractorAlg?.start(),
        this.extractorIz?.start(),
        this.extractorBeradrome?.start(),
        this.extractorBex?.start(),
        this.extractorBerp?.start(),
        this.extractorHoneySwap?.start(),
        this.extractorMarginal?.start(),
        this.extractorComposableStableBalancerV2?.start(),
        this.extractorWeightedBalancerV2?.start(),
      ].filter((e) => e !== undefined),
    )
    await this.prefetch(tokensBaseSet, tokensAdditionalSet)
    if (this.cacheDir !== '')
      this.printTokensPoolsQuantity(
        this.cacheDir,
        `TokensStatus-${this.multiCallAggregator?.chainId}`,
      )
    this.reportRequestStatistics()
  }

  lastRequestStartedNum = 0
  rpcCalled = 0
  rpcProcessed = 0
  rpcFailed = 0
  rpcMCalled = 0
  rpcMProcessed = 0
  rpcMFailed = 0
  rpcTime = 0
  lastRequestLogTime = Date.now()
  reportRequestStatistics() {
    if (!this.logging) return
    //if (this.lastRequestStartedNum < this.requestStartedNum) {
    const now = Date.now()
    logger.extractorInfo(
      `${this.multiCallAggregator.chainId} Requests: ` +
        `${this.requestStartedNum} total, ` +
        `${this.requestStartedNum - this.requestFinishedNum} pending, ` +
        `${this.requestFailedNum} failed, ` +
        `${
          this.requestStartedNum - this.lastRequestStartedNum
        } in the last ${Math.round(
          (now - this.lastRequestLogTime) / 1000,
        )} sec`,
    )
    this.lastRequestStartedNum = this.requestStartedNum
    //}

    const processed =
      this.multiCallAggregator.totalCallsProcessed - this.rpcProcessed
    const processedM =
      this.multiCallAggregator.totalMCallsProcessed - this.rpcMProcessed
    logger.extractorInfo(
      `${this.multiCallAggregator.chainId} RPC last ${Math.round(
        (now - this.lastRequestLogTime) / 1000,
      )} sec: Calls` +
        ` +${this.multiCallAggregator.totalCalls - this.rpcCalled}` +
        ` -${processed}` +
        ` x${this.multiCallAggregator.totalCallsFailed - this.rpcFailed}` +
        ` p${
          this.multiCallAggregator.totalCalls -
          this.multiCallAggregator.totalCallsProcessed -
          this.multiCallAggregator.totalCallsFailed
        }` +
        ` ${
          processed > 0
            ? Math.round(
                (this.multiCallAggregator.totalTimeSpent - this.rpcTime) /
                  processed,
              )
            : 0
        }ms, MultiCalls` +
        ` +${this.multiCallAggregator.totalMCalls - this.rpcMCalled}` +
        ` -${processedM}` +
        ` x${this.multiCallAggregator.totalMCallsFailed - this.rpcMFailed}` +
        ` p${
          this.multiCallAggregator.totalMCalls -
          this.multiCallAggregator.totalMCallsProcessed -
          this.multiCallAggregator.totalMCallsFailed
        }` +
        ` ${
          processedM > 0
            ? Math.round(
                (this.multiCallAggregator.totalTimeSpent - this.rpcTime) /
                  processedM,
              )
            : 0
        }ms`,
    )
    this.rpcCalled = this.multiCallAggregator.totalCalls
    this.rpcProcessed = this.multiCallAggregator.totalCallsProcessed
    this.rpcFailed = this.multiCallAggregator.totalCallsFailed
    this.rpcMCalled = this.multiCallAggregator.totalMCalls
    this.rpcMProcessed = this.multiCallAggregator.totalMCallsProcessed
    this.rpcMFailed = this.multiCallAggregator.totalMCallsFailed
    this.rpcTime = this.multiCallAggregator.totalTimeSpent

    this.lastRequestLogTime = now
    setTimeout(() => this.reportRequestStatistics(), 60_000)
  }

  getPoolCodesForTokens(tokens: Token[]): PoolCode[] {
    ++this.requestStartedNum
    try {
      const tokenMap = new Map<string, Token>()
      tokens.forEach((t) => tokenMap.set(t.address, t))
      const tokensUnique = Array.from(tokenMap.values())

      const pools2 = this.extractorV2
        ? this.extractorV2.getPoolsForTokens(tokensUnique).prefetched
        : []
      const pools3 = this.extractorV3
        ? (this.extractorV3
            .getWatchersForTokens(tokensUnique)
            .prefetched.map((w) => w.getPoolCode())
            .filter((pc) => pc !== undefined) as PoolCode[])
        : []
      const poolsAlg = this.extractorAlg
        ? (this.extractorAlg
            .getWatchersForTokens(tokensUnique)
            .prefetched.map((w) => w.getPoolCode())
            .filter((pc) => pc !== undefined) as PoolCode[])
        : []
      const poolsIz = this.extractorIz
        ? (this.extractorIz
            .getWatchersForTokens(tokensUnique)
            .prefetched.map((w) => w.getPoolCode())
            .filter((pc) => pc !== undefined) as PoolCode[])
        : []
      const poolsBeradrome = this.extractorBeradrome
        ? this.extractorBeradrome.getPoolsForTokens(tokensUnique).prefetched
        : []
      const poolsBex = this.extractorBex
        ? this.extractorBex.getPoolsForTokens(tokensUnique).prefetched
        : []
      const poolsBerp = this.extractorBerp
        ? this.extractorBerp.getPoolsForTokens(tokensUnique).prefetched
        : []
      const poolsHoneySwap =
        this.extractorHoneySwap?.getPoolsForTokens(tokensUnique).prefetched ??
        []
      const poolsMarginal =
        this.extractorMarginal?.getPoolsForTokens(tokensUnique).prefetched ?? []
      const poolComposableStableBalancerV2 =
        this.extractorComposableStableBalancerV2?.getPoolsForTokens(
          tokensUnique,
        ).prefetched ?? []
      const poolWeightedBalancerV2 =
        this.extractorWeightedBalancerV2?.getPoolsForTokens(tokensUnique)
          .prefetched ?? []

      ++this.requestFinishedNum
      return pools2
        .concat(pools3)
        .concat(poolsAlg)
        .concat(poolsIz)
        .concat(poolsBeradrome)
        .concat(poolsBex)
        .concat(poolsBerp)
        .concat(poolsHoneySwap)
        .concat(poolsMarginal)
        .concat(poolComposableStableBalancerV2)
        .concat(poolWeightedBalancerV2)
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  // downloads pools for all pairs from tokensBaseSet and between tokensBaseSet and tokensAdditionalSet
  async prefetch(
    tokensBaseSet: Token[],
    tokensAdditionalSet: Token[],
  ): Promise<void> {
    ++this.requestStartedNum
    try {
      const baseMap = new Map<string, Token>()
      tokensBaseSet.forEach((t) => baseMap.set(t.address, t))
      const baseUnique = Array.from(baseMap.values())

      const addMap = new Map<string, Token>()
      tokensAdditionalSet.forEach((t) => {
        if (baseMap.get(t.address) === undefined) addMap.set(t.address, t)
      })
      const addUnique = Array.from(addMap.values())

      let fetching: Promise<unknown>[] = []

      if (this.extractorV2) {
        fetching = fetching.concat(
          this.extractorV2.getPoolsForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorV2.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorV3) {
        fetching = fetching.concat(
          this.extractorV3.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorV3.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorAlg) {
        fetching = fetching.concat(
          this.extractorAlg.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorAlg.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorIz) {
        fetching = fetching.concat(
          this.extractorIz.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorIz.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorBeradrome) {
        fetching = fetching.concat(
          this.extractorBeradrome.getPoolsForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorBeradrome.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorMarginal) {
        fetching.push(
          this.extractorMarginal.getPoolsForTokens(baseUnique).fetching,
        )
        fetching.push(
          this.extractorMarginal.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorComposableStableBalancerV2) {
        fetching.push(
          this.extractorComposableStableBalancerV2.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorComposableStableBalancerV2.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorWeightedBalancerV2) {
        fetching.push(
          this.extractorWeightedBalancerV2.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorWeightedBalancerV2.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      // Bex no prefetch required
      // Berp no prefetch required
      // HoneySwap no prefetch required
      await Promise.allSettled(fetching)
      ++this.requestFinishedNum
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  addRequestedPair(t0: Token, t1: Token) {
    if (t0.address > t1.address) {
      const t = t0
      t0 = t1
      t1 = t
    }
    const set = this.requestedPairs.get(t0.address)
    if (set === undefined)
      this.requestedPairs.set(t0.address, new Set([t1.address]))
    else set.add(t1.address)
  }

  async getPoolCodesBetweenTokenSets(
    tokens1: Token[],
    tokens2: Token[],
  ): Promise<PoolCode[]> {
    ++this.requestStartedNum
    try {
      const map1 = new Map<string, Token>()
      tokens1.forEach((t) => map1.set(t.address, t))
      const tokens1Unique = Array.from(map1.values())

      const map2 = new Map<string, Token>()
      tokens2.forEach((t) => {
        if (map1.get(t.address) === undefined) map2.set(t.address, t)
      })
      const tokens2Unique = Array.from(map2.values())

      let prefetchedAll: (PoolCode | undefined)[] = []
      let fetchingAll: Promise<unknown>[] = []

      if (this.extractorV2) {
        const { prefetched, fetching } =
          this.extractorV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorV3) {
        const { prefetched, fetching } =
          this.extractorV3.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorAlg) {
        const { prefetched, fetching } =
          this.extractorAlg.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorIz) {
        const { prefetched, fetching } =
          this.extractorIz.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBeradrome) {
        const { prefetched, fetching } =
          this.extractorBeradrome.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBex) {
        const { prefetched, fetching } =
          this.extractorBex.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBerp) {
        const { prefetched, fetching } =
          this.extractorBerp.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorHoneySwap) {
        const { prefetched, fetching } =
          this.extractorHoneySwap.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorMarginal) {
        const { prefetched, fetching } =
          this.extractorMarginal.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorComposableStableBalancerV2) {
        const { prefetched, fetching } =
          this.extractorComposableStableBalancerV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorWeightedBalancerV2) {
        const { prefetched, fetching } =
          this.extractorWeightedBalancerV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }

      const fetchedAll = await Promise.allSettled(fetchingAll)
      const res = prefetchedAll
        .concat(
          fetchedAll.flatMap((p) => {
            if (p.status === 'fulfilled') {
              const value = p.value
              // Extract watchers
              if (value === undefined) return undefined
              if (value instanceof PoolCode) return value
              if (value instanceof IzumiWatcher) return value.getPoolCode()
              if (value instanceof UniV3PoolWatcher) return value.getPoolCode()
              if (value instanceof AlgebraPoolWatcher)
                return value.getPoolCode()
              if (Array.isArray(value)) {
                return value.map((v) => {
                  if (v === undefined) return undefined
                  if (v instanceof PoolCode) return v
                })
              }
            }
          }),
        )
        .filter((p) => p !== undefined) as PoolCode[]

      tokens1Unique.forEach((t0) => {
        tokens2Unique.forEach((t1) => {
          this.addRequestedPair(t0, t1)
        })
      })
      ++this.requestFinishedNum
      return res
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  getPoolCodesForTokensFull(tokens: Token[]): {
    prefetched: PoolCode[]
    fetchingNumber: number
  } {
    ++this.requestStartedNum
    try {
      const tokenMap = new Map<string, Token>()
      tokens.forEach((t) => tokenMap.set(t.address, t))
      const tokensUnique = Array.from(tokenMap.values())

      let prefetched: PoolCode[] = []
      let fetchingNumber = 0
      if (this.extractorV2) {
        const pools2 = this.extractorV2.getPoolsForTokens(tokensUnique)
        prefetched = pools2.prefetched
        fetchingNumber = pools2.fetching.length
      }
      if (this.extractorV3) {
        const pools3 = this.extractorV3.getWatchersForTokens(tokensUnique)
        const pools3Prefetched = pools3.prefetched
          .map((w) => w.getPoolCode())
          .filter((pc) => pc !== undefined) as PoolCode[]

        prefetched = prefetched.concat(pools3Prefetched)
        fetchingNumber += pools3.fetching.length
      }
      if (this.extractorAlg) {
        const poolsAlg = this.extractorAlg.getWatchersForTokens(tokensUnique)
        const poolsAlgPrefetched = poolsAlg.prefetched
          .map((w) => w.getPoolCode())
          .filter((pc) => pc !== undefined) as PoolCode[]

        prefetched = prefetched.concat(poolsAlgPrefetched)
        fetchingNumber += poolsAlg.fetching.length
      }
      if (this.extractorIz) {
        const pools3 = this.extractorIz.getWatchersForTokens(tokensUnique)
        const pools3Prefetched = pools3.prefetched
          .map((w) => w.getPoolCode())
          .filter((pc) => pc !== undefined) as PoolCode[]

        prefetched = prefetched.concat(pools3Prefetched)
        fetchingNumber += pools3.fetching.length
      }
      if (this.extractorBeradrome) {
        const poolsBeradrome =
          this.extractorBeradrome.getPoolsForTokens(tokensUnique)
        prefetched = poolsBeradrome.prefetched
        fetchingNumber = poolsBeradrome.fetching.length
      }
      if (this.extractorBex) {
        const poolsBex = this.extractorBex.getPoolsForTokens(tokensUnique)
        prefetched = poolsBex.prefetched
        fetchingNumber = poolsBex.fetching.length
      }
      if (this.extractorBerp) {
        const poolsBerp = this.extractorBerp.getPoolsForTokens(tokensUnique)
        prefetched = poolsBerp.prefetched
        fetchingNumber = poolsBerp.fetching.length
      }
      if (this.extractorHoneySwap) {
        const poolsHoneySwap =
          this.extractorHoneySwap.getPoolsForTokens(tokensUnique)
        prefetched = poolsHoneySwap.prefetched
        fetchingNumber = poolsHoneySwap.fetching.length
      }
      if (this.extractorMarginal) {
        const poolsHoneySwap =
          this.extractorMarginal.getPoolsForTokens(tokensUnique)
        prefetched = poolsHoneySwap.prefetched
        // IMPORTANT: skip fetching since this does not return the accurate value. Seems like this function is unused so this is safe for now
      }
      if (this.extractorComposableStableBalancerV2) {
        const poolsBalancerV2 =
          this.extractorComposableStableBalancerV2.getPoolsForTokens(
            tokensUnique,
          )
        prefetched = poolsBalancerV2.prefetched
        // IMPORTANT: skip fetching since this is not the real number of pools. We artificially create C(total multi pool tokens, 2) pools for each balancer pool
      }
      if (this.extractorWeightedBalancerV2) {
        const poolsBalancerV2 =
          this.extractorWeightedBalancerV2.getPoolsForTokens(tokensUnique)
        prefetched = poolsBalancerV2.prefetched
        // IMPORTANT: skip fetching since this is not the real number of pools. We artificially create C(total multi pool tokens, 2) pools for each balancer pool
      }
      for (let i = 0; i < tokensUnique.length; ++i) {
        for (let j = i + 1; j < tokensUnique.length; ++j) {
          this.addRequestedPair(tokensUnique[i], tokensUnique[j])
        }
      }
      ++this.requestFinishedNum
      return { prefetched, fetchingNumber }
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  async getPoolCodesForTokensAsync(
    tokens: Token[],
    timeout: number,
  ): Promise<PoolCode[]> {
    ++this.requestStartedNum
    try {
      let poolsV2: PoolCode[] = []
      let watchersV3: UniV3PoolWatcher[] = []
      let watchersAlg: AlgebraPoolWatcher[] = []
      let watchersIz: IzumiWatcher[] = []
      let poolsBeradrome: BeradromePoolCode | BeradromeRedeemPoolCode[] = []
      let poolsBex: BexCrocSwapPoolCode[] = []
      let poolsBerp: BerpPoolCode[] = []
      let poolsHoneySwap: HoneySwapPoolCode[] = []
      let poolsMarginal: MarginalPoolCode[] = []
      let poolsComposableStableBalancerV2: BalancerV2ComposableStablePoolCode[] =
        []
      let poolsWeightedBalancerV2: BalancerV2WeightedPoolCode[] = []
      let promises: Promise<void>[] = []

      const tokenMap = new Map<string, Token>()
      tokens.forEach((t) => tokenMap.set(t.address, t))
      const tokensUnique = Array.from(tokenMap.values())

      if (this.extractorV2) {
        const { prefetched, fetching } =
          this.extractorV2.getPoolsForTokens(tokensUnique)
        poolsV2 = prefetched
        promises = fetching.map(async (p) => {
          const pc = await p
          if (pc !== undefined) poolsV2.push(pc)
        })
      }

      if (this.extractorV3) {
        const { prefetched, fetching } =
          this.extractorV3.getWatchersForTokens(tokensUnique)
        watchersV3 = prefetched
        prefetched.forEach((w) => {
          if (w.getStatus() !== UniV3PoolWatcherStatus.All)
            promises.push(w.downloadFinished())
        })
        promises = promises.concat(
          fetching.map(async (p) => {
            const w = await p
            if (w === undefined) return
            watchersV3.push(w)
            if (w.getStatus() !== UniV3PoolWatcherStatus.All)
              await w.downloadFinished()
          }),
        )
      }

      if (this.extractorAlg) {
        const { prefetched, fetching } =
          this.extractorAlg.getWatchersForTokens(tokensUnique)
        watchersAlg = prefetched
        prefetched.forEach((w) => {
          if (w.getStatus() !== AlgebraPoolWatcherStatus.All)
            promises.push(w.downloadFinished())
        })
        promises = promises.concat(
          fetching.map(async (p) => {
            const w = await p
            if (w === undefined) return
            watchersAlg.push(w)
            if (w.getStatus() !== AlgebraPoolWatcherStatus.All)
              await w.downloadFinished()
          }),
        )
      }

      if (this.extractorBeradrome) {
        // Nothing to fetch
        const { prefetched } =
          this.extractorBeradrome.getPoolsForTokens(tokensUnique)
        poolsBeradrome = prefetched
      }

      if (this.extractorIz) {
        const { prefetched, fetching } =
          this.extractorIz.getWatchersForTokens(tokensUnique)
        watchersIz = prefetched
        prefetched.forEach((w) => {
          if (w.getStatus() !== IzumiPoolWatcherStatus.All)
            promises.push(w.statusAll())
        })
        promises = promises.concat(
          fetching.map(async (p) => {
            const w = await p
            if (w === undefined) return
            watchersIz.push(w)
            if (w.getStatus() !== IzumiPoolWatcherStatus.All)
              await w.statusAll()
          }),
        )
      }

      if (this.extractorBex) {
        const { prefetched, fetching } =
          this.extractorBex.getPoolsForTokens(tokensUnique)
        poolsBex = prefetched
        promises = fetching.map(async (p) => {
          const pc = await p
          if (pc !== undefined) poolsBex.push(pc)
        })
      }

      if (this.extractorBerp) {
        const { prefetched } =
          this.extractorBerp.getPoolsForTokens(tokensUnique)
        poolsBerp = prefetched
      }

      if (this.extractorHoneySwap) {
        const { prefetched } =
          this.extractorHoneySwap.getPoolsForTokens(tokensUnique)
        poolsHoneySwap = prefetched
      }

      if (this.extractorMarginal) {
        const { prefetched } =
          this.extractorMarginal.getPoolsForTokens(tokensUnique)
        poolsMarginal = prefetched
      }

      if (this.extractorComposableStableBalancerV2) {
        const { prefetched } =
          this.extractorComposableStableBalancerV2.getPoolsForTokens(
            tokensUnique,
          )
        poolsComposableStableBalancerV2 = prefetched
      }

      if (this.extractorWeightedBalancerV2) {
        const { prefetched } =
          this.extractorWeightedBalancerV2.getPoolsForTokens(tokensUnique)
        poolsWeightedBalancerV2 = prefetched
      }

      await Promise.any([Promise.allSettled(promises), delay(timeout)])
      // Extracting watchers
      const poolsV3 = watchersV3
        .map((w) => w.getPoolCode())
        .filter(
          (pc) =>
            pc !== undefined && pc.pool.reserve0 > 0n && pc.pool.reserve1 > 0n,
        ) as PoolCode[]
      const poolsAlg = watchersAlg
        .map((w) => w.getPoolCode())
        .filter(
          (pc) =>
            pc !== undefined && pc.pool.reserve0 > 0n && pc.pool.reserve1 > 0n,
        ) as PoolCode[]
      const poolsIz = watchersIz
        .map((w) => w.getPoolCode())
        .filter(
          (pc) =>
            pc !== undefined && pc.pool.reserve0 > 0n && pc.pool.reserve1 > 0n,
        ) as PoolCode[]

      for (let i = 0; i < tokensUnique.length; ++i) {
        for (let j = i + 1; j < tokensUnique.length; ++j) {
          this.addRequestedPair(tokensUnique[i], tokensUnique[j])
        }
      }
      ++this.requestFinishedNum
      return poolsV3
        .concat(poolsAlg)
        .concat(poolsV2)
        .concat(poolsIz)
        .concat(poolsBeradrome)
        .concat(poolsBex)
        .concat(poolsBerp)
        .concat(poolsHoneySwap)
        .concat(poolsMarginal)
        .concat(poolsComposableStableBalancerV2)
        .concat(poolsWeightedBalancerV2)
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  getTokensPoolsQuantity(): [Token, number][] {
    const tokenMap: Map<Token, number> = new Map()
    if (this.extractorV2) this.extractorV2.getTokensPoolsQuantity(tokenMap)
    if (this.extractorV3) this.extractorV3.getTokensPoolsQuantity(tokenMap)
    if (this.extractorAlg) this.extractorAlg.getTokensPoolsQuantity(tokenMap)
    if (this.extractorIz) this.extractorIz.getTokensPoolsQuantity(tokenMap)
    if (this.extractorBeradrome)
      this.extractorBeradrome.getTokensPoolsQuantity(tokenMap)
    if (this.extractorBex) this.extractorBex.getTokensPoolsQuantity(tokenMap)
    if (this.extractorBerp) this.extractorBerp.getTokensPoolsQuantity(tokenMap)
    if (this.extractorHoneySwap)
      this.extractorHoneySwap.getTokensPoolsQuantity(tokenMap)
    if (this.extractorMarginal)
      this.extractorMarginal.getTokensPoolsQuantity(tokenMap)
    if (this.extractorComposableStableBalancerV2)
      this.extractorComposableStableBalancerV2.getTokensPoolsQuantity(tokenMap)
    if (this.extractorWeightedBalancerV2)
      this.extractorWeightedBalancerV2.getTokensPoolsQuantity(tokenMap)

    return Array.from(tokenMap.entries()).sort(([, a], [, b]) => b - a)
  }

  async printTokensPoolsQuantity(...paths: string[]) {
    try {
      const filePath = path.resolve(...paths)
      const stats = this.getTokensPoolsQuantity()

      let data = `Total tokens: ${stats.length}\n`
      data += 'Quantity of pools for tokens\n'

      const tokenNum = Math.min(stats.length, 30)
      for (let i = 0; i < tokenNum; ++i) {
        const [token, num] = stats[i]
        data += `${token.address} ${token.symbol} ${num}\n`
      }

      await Bun.write(filePath, data)
    } catch (_e) {
      // do nothing
    }
  }

  getCurrentPoolCodes(): PoolCode[] {
    const pools2 = this.extractorV2
      ? this.extractorV2.getCurrentPoolCodes()
      : []
    const pools3 = this.extractorV3
      ? this.extractorV3.getCurrentPoolCodes()
      : []
    const poolsAlg = this.extractorAlg
      ? this.extractorAlg.getCurrentPoolCodes()
      : []
    const poolsIz = this.extractorIz
      ? this.extractorIz.getCurrentPoolCodes()
      : []
    const poolsBeradrome = this.extractorBeradrome
      ? this.extractorBeradrome.getCurrentPoolCodes()
      : []
    const poolsBex = this.extractorBex
      ? this.extractorBex.getCurrentPoolCodes()
      : []
    const poolsBerp = this.extractorBerp
      ? this.extractorBerp.getCurrentPoolCodes()
      : []
    const poolsHoneySwap = this.extractorHoneySwap
      ? this.extractorHoneySwap.getCurrentPoolCodes()
      : []
    const poolsMarginal = this.extractorMarginal
      ? this.extractorMarginal.getCurrentPoolCodes()
      : []
    const poolComposableStableBalancerV2 = this
      .extractorComposableStableBalancerV2
      ? this.extractorComposableStableBalancerV2.getCurrentPoolCodes()
      : []
    const poolsWeightedBalancerV2 = this.extractorWeightedBalancerV2
      ? this.extractorWeightedBalancerV2.getCurrentPoolCodes()
      : []
    return pools2
      .concat(pools3)
      .concat(poolsAlg)
      .concat(poolsIz)
      .concat(poolsBeradrome)
      .concat(poolsBex)
      .concat(poolsBerp)
      .concat(poolsHoneySwap)
      .concat(poolsMarginal)
      .concat(poolComposableStableBalancerV2)
      .concat(poolsWeightedBalancerV2)
  }

  // side effect: updated pools list is cleared
  getCurrentPoolCodesUpdate(): PoolCode[] {
    const pools2 = this.extractorV2?.getUpdatedPoolCodes() ?? []
    const pools3 = this.extractorV3?.getUpdatedPoolCodes() ?? []
    const poolsAlg = this.extractorAlg?.getUpdatedPoolCodes() ?? []
    // TODO: add updated pool codes for Izumi
    // TODO: add updated pool codes for Beradrome
    // TODO: addd updated pool codes for Bex
    // TODO: add updated pool codes for Berp
    // TODO: add updated pool codes for HoneySwap
    // TODO: add updated pool codes for Marginal
    return pools2.concat(pools3).concat(poolsAlg)
  }

  isStarted(): boolean {
    if (this.extractorV2 && !this.extractorV2.isStarted()) return false
    if (this.extractorV3 && !this.extractorV3.isStarted()) return false
    if (this.extractorAlg && !this.extractorAlg.isStarted()) return false
    if (this.extractorIz && !this.extractorIz.isStarted()) return false
    if (this.extractorBeradrome && !this.extractorBeradrome.isStarted())
      return false
    if (this.extractorBex && !this.extractorBex.isStarted) return false
    if (this.extractorBerp && !this.extractorBerp.isStarted) return false
    if (this.extractorHoneySwap && !this.extractorHoneySwap.isStarted)
      return false
    if (this.extractorMarginal && !this.extractorMarginal.isStarted)
      return false
    if (
      this.extractorComposableStableBalancerV2 &&
      !this.extractorComposableStableBalancerV2.isStarted
    )
      return false
    if (
      this.extractorWeightedBalancerV2 &&
      !this.extractorWeightedBalancerV2.isStarted
    )
      return false

    return true
  }
}
