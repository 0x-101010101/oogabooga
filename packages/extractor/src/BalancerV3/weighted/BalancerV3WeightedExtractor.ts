import {
  AddressMap,
  multicallWithBlock,
  reliableFetchJson,
  safeError,
  safeReliableTry,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph/currency'
import {
  type ChainLiquidityProviders,
  routeGasEstimates,
} from '@oogabooga/graph/router'
import {
  BalV3WeightedPoolCore,
  BalV3WeightedRPool,
} from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import { BalancerV3WeightedPoolCode } from '../../../../graph/src/router/pool-codes/balancerV3/BalancerV3WeighredPoolCode.js'
import { WEIGHTED_POOL_ABI } from '../../BalancerV2/abi/BalancerV2WeigthedPool.abi.js'
import {
  type EventType,
  type LogFilter2,
  MemoryProfiler,
  type TokenManager,
} from '../../index.js'
import { PermanentCache } from '../../PermanentCache.js'
import { BALANCERV3_VAULT_EXENSION_ABI } from '../abi/BalancerV3VaultExtension.abi.js'
import {
  type BalancerV3Pool,
  BalancerV3SubgraphPoolType,
  type BalancerV3SupportedChainIds,
  type BalV3WeightedPoolState,
  balancerV3PoolsResponseSchema,
  type FactoryBalancerV3Weighted,
  getChainFilterForSubgraph,
  type PoolCoreMetadata,
  SupportedPoolTypes,
} from '../types.js'
import { findTokenIndex } from '../utils.js'
import { balancerWeightedVaultEvents } from './BalancerV3WeightedEvents.js'

export class BalancerV3WeightedExtractor {
  private readonly factory: FactoryBalancerV3Weighted
  public readonly client: PublicClient
  private readonly tokenManager: TokenManager
  public started = false

  public poolMap: AddressMap<BalV3WeightedPoolState> = new AddressMap()
  private poolPermanentCache: PermanentCache<PoolCoreMetadata>

  protected readonly logPrefix: string
  private readonly memoryProfiler = new MemoryProfiler('BalancerV3Weighted')

  constructor(
    client: PublicClient,
    factory: FactoryBalancerV3Weighted,
    cacheDir: string,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.logPrefix = 'BalancerV3(Weighted)'
    this.factory = factory
    this.client = client
    this.tokenManager = tokenManager

    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `${this.logPrefix}-${this.client.chain?.id}`,
    )

    logFilter.addFilter(balancerWeightedVaultEvents, (logs?: Log[]) => {
      if (!logs) {
        logger.warning(
          `${this.logPrefix}: Log collecting failed. Pools refetching`,
        )
        this.fetchLatestPools()
        return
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
        `${this.logPrefix}: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  processLog(l: Log): EventType {
    try {
      if (l.blockNumber === null || l.blockHash === null) return 'eventIgnore'

      if (isAddressEqual(l.address, this.factory.vault)) {
        const { eventName, args } = decodeEventLog({
          abi: balancerWeightedVaultEvents,
          data: l.data,
          topics: l.topics,
        })

        const poolTracker = this.poolMap.get(args.pool)
        if (!poolTracker) return 'eventIgnore'

        if (poolTracker && l.removed) {
          this.fetchLatestPool(poolTracker)
          return 'eventRemoved'
        }

        switch (eventName) {
          case 'Swap': {
            const tokenIn = args.tokenIn
            const tokenOut = args.tokenOut
            const amountIn = args.amountIn
            const amountOut = args.amountOut

            const token0Index = findTokenIndex(poolTracker, tokenIn)
            const token1Index = findTokenIndex(poolTracker, tokenOut)

            if (token0Index === -1 || token1Index === -1) return 'eventIgnore'

            this.applyReserveIndexDelta(poolTracker, token0Index, amountIn)
            this.applyReserveIndexDelta(poolTracker, token1Index, -amountOut)

            return 'eventKnown'
          }

          case 'LiquidityAdded': {
            const amountsAdded = [...args.amountsAddedRaw]
            const feesAdded = [...args.swapFeeAmountsRaw]

            if (amountsAdded?.length === poolTracker.reserves.length) {
              this.applyReserveArrayDelta(poolTracker, amountsAdded)
            }
            if (feesAdded?.length === poolTracker.reserves.length) {
              this.applyReserveArrayDelta(poolTracker, feesAdded)
            }
            return 'eventKnown'
          }

          case 'LiquidityRemoved': {
            const amountsRemoved = [...args.amountsRemovedRaw]
            const feesAdded = [...args.swapFeeAmountsRaw]

            if (amountsRemoved?.length === poolTracker.reserves.length) {
              this.applyReserveArrayDelta(poolTracker, amountsRemoved)
            }
            if (feesAdded?.length === poolTracker.reserves.length) {
              this.applyReserveArrayDelta(poolTracker, feesAdded)
            }
            return 'eventKnown'
          }

          case 'SwapFeePercentageChanged': {
            if (args.swapFeePercentage === undefined) return 'eventIgnore'
            poolTracker.fee = BigInt(args.swapFeePercentage)
            this.poolMap.set(args.pool, poolTracker)
            return 'eventKnown'
          }
          default:
            return 'eventUnknown'
        }
      }

      return 'eventIgnore'
    } catch (e) {
      logger.extractorError(
        `Log processing for pool ${l.address} threw an exception`,
        e,
      )
      return 'eventRemoved'
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const cachedPools: Set<string> = new Set()
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const promises = cachedRecords.map(async (r) => {
      if (cachedPools.has(r.address.toLowerCase())) return
      cachedPools.add(r.address.toLowerCase())
      try {
        await this.addPool(r)
      } catch (e) {
        logger.extractorError(
          `${this.logPrefix}: Pool ${r.address} reading from cache failed`,
          e,
        )
      }
    })

    logger.info(
      `${this.logPrefix}: ${cachedPools.size} pools were taken from cache`,
    )
    await Promise.allSettled(promises)
    logger.extractorInfo(
      `${this.logPrefix}: Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.poolMap.size} pools)`,
    )

    await this.fetchLatestPools()
    this.started = true
  }

  private async fetchLatestPools() {
    await Promise.all(
      Array.from(this.poolMap.values()).map(async (poolTracker) =>
        this.fetchLatestPool(poolTracker),
      ),
    )
  }

  protected async fetchLatestPool(
    poolTracker: BalV3WeightedPoolState,
  ): Promise<void> {
    const [err, poolData] = await this.queryOnChainData(poolTracker.poolAddress)

    if (err) {
      logger.error(
        `${this.logPrefix}: Error updating pool data-${poolTracker.poolAddress}`,
        err,
      )
      return
    }

    if (!poolData) {
      logger.warning(
        `${this.logPrefix}: Pool not found-${poolTracker.poolAddress} on fetchLatestPool`,
      )
      return
    }

    this.poolMap.set(poolTracker.poolAddress, poolData)
  }

  private async addPool(poolCoreMetadata: PoolCoreMetadata) {
    const poolTracker = this.poolMap.get(poolCoreMetadata.address)

    if (poolTracker) return
    // Use the first available factory for cached pools
    // In practice, you might want to store factory info in cache metadata

    const [poolOnChainDataErr, poolOnChainData] = await this.queryOnChainData(
      poolCoreMetadata.address,
    )

    if (poolOnChainDataErr || !poolOnChainData) {
      logger.warning(
        `${this.logPrefix}: Pool error-${poolCoreMetadata.address} on addPool`,
        poolOnChainDataErr,
      )
      return
    }

    const { ...onChainData } = poolOnChainData

    this.poolMap.set(poolCoreMetadata.address, onChainData)

    logger.extractorInfo(
      `BalancerV3: Pool added from cache ${poolCoreMetadata.poolType} ${poolCoreMetadata.address} ${onChainData.tokens.map((t) => t.symbol).join(', ')}`,
    )
  }

  protected async queryOnChainData(poolAddress: Address) {
    const [resultsErr, resultsResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: [
          // Vault calls
          {
            address: this.factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getPoolTokenInfo',
            args: [poolAddress],
          },
          {
            address: this.factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getPoolTokenRates',
            args: [poolAddress],
          },
          {
            address: this.factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getStaticSwapFeePercentage',
            args: [poolAddress],
          },
          // Pool calls
          {
            address: poolAddress,
            abi: WEIGHTED_POOL_ABI,
            functionName: 'getNormalizedWeights',
          },
        ],
      }),
    )

    if (resultsErr) {
      return safeError(resultsErr)
    }

    const { blockNumber, results: resultsData } = resultsResponse
    const [
      [tokens, , rawBalances],
      [_decimalScalingFactors, tokenRates],
      swapFeePercentage,
      normalizedWeights,
    ] = resultsData

    // Get known tokens
    const knownTokens = (
      await Promise.all(tokens.map((t) => this.tokenManager.findToken(t)))
    )
      .map((t) => t?.toRToken)
      .filter((kt) => !!kt)

    if (knownTokens.length !== tokens.length) {
      logger.warning(`${this.logPrefix}: Pool could not find all tokens`)
      return safeResult(undefined)
    }

    return safeResult({
      vault: this.factory.vault,
      aggregatorRouter: this.factory.aggregatorRouter,
      poolAddress,
      tokens: knownTokens,
      fee: swapFeePercentage,
      reserves: [...rawBalances],
      tokenRates: [...tokenRates],
      normalizedWeights: [...normalizedWeights],
      blockNumber: Number(blockNumber),
    })
  }

  getCurrentPoolCodes(): BalancerV3WeightedPoolCode[] {
    return Array.from(this.poolMap.values())
      .map((core) => {
        return this.getPoolCodes(
          new BalV3WeightedPoolCore(core),
          this.factory.provider,
        )
      })
      .filter((p) => !!p)
      .flat()
  }

  public getPoolCodes(
    core: BalV3WeightedPoolCore,
    provider: ChainLiquidityProviders<BalancerV3SupportedChainIds>,
  ): BalancerV3WeightedPoolCode[] {
    const pools: BalancerV3WeightedPoolCode[] = []

    // Create a pool for each token pair
    for (let i = 0; i < core.tokens.length; ++i) {
      for (let j = i + 1; j < core.tokens.length; ++j) {
        pools.push(
          new BalancerV3WeightedPoolCode(
            new BalV3WeightedRPool(
              core,
              i,
              j,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
              routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
            ),
            provider,
            'BalancerV3Weighted',
          ),
        )
      }
    }

    return pools
  }

  public getPoolsForTokens(tokens: Token[]): {
    prefetched: BalancerV3WeightedPoolCode[]
    fetching: Promise<BalancerV3WeightedPoolCode[] | undefined>
  } {
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: BalancerV3WeightedPoolCode[]
    fetching: Promise<BalancerV3WeightedPoolCode[] | undefined>
  } {
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  private getPrefetchedPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): BalancerV3WeightedPoolCode[] {
    let prefetched: BalancerV3WeightedPoolCode[] = []

    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]

      const pools = Array.from(this.poolMap.values())
        .filter(({ tokens }) => {
          return (
            tokens.find((t) => isAddressEqual(t.address, token0.address)) &&
            tokens.find((t) => isAddressEqual(t.address, token1.address))
          )
        })
        .flatMap((p) =>
          this.getPoolCodes(
            new BalV3WeightedPoolCore(p),
            this.factory.provider,
          ),
        )
      prefetched = prefetched.concat(pools)
    }

    return prefetched
  }

  private async queryPoolsMetadata() {
    const query = `
      query PoolGetPools($where: GqlPoolFilter) {
        poolGetPools(where: $where) {
          id
          poolTokens {
            address
          }
          type
          address
        }
      }
    `

    const variables = {
      where: {
        chainIn: getChainFilterForSubgraph(
          this.client.chain?.id as BalancerV3SupportedChainIds,
        ),
        poolTypeIn: BalancerV3SubgraphPoolType.WEIGHTED,
      },
    }

    const request = new Request(this.factory.subgraphUrl!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    })

    const [err, res] = await reliableFetchJson(
      balancerV3PoolsResponseSchema,
      request,
    )

    if (err) {
      logger.error(`${this.logPrefix}: Failed to query pools metadata`, err)
      return safeError(err)
    }

    return safeResult(res.data.poolGetPools)
  }

  private async getFetchingPoolsForTokenPairs(tokenPairs: [Token, Token][]) {
    const [err, allPoolsMetadata] = await this.queryPoolsMetadata()
    if (err) {
      logger.debug(
        `${this.logPrefix}: Error fetching pools for factory ${this.factory.vault}`,
        err,
      )
      return
    }

    const eligiblePools: {
      pool: BalancerV3Pool
      factory: FactoryBalancerV3Weighted
    }[] = []

    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]

      for (const pool of allPoolsMetadata) {
        const hasToken0 = pool.poolTokens.some(({ address }) =>
          isAddressEqual(address, token0.address),
        )
        const hasToken1 = pool.poolTokens.some(({ address }) =>
          isAddressEqual(address, token1.address),
        )

        if (hasToken0 && hasToken1 && pool.type === 'WEIGHTED') {
          const existingTracker = this.poolMap.get(pool.address as Address)
          if (!existingTracker) {
            eligiblePools.push({ pool, factory: this.factory })
          }
        }
      }
    }

    const poolsWithData = await Promise.all(
      eligiblePools.map(async ({ pool, factory }) => {
        const [err, poolData] = await this.queryOnChainData(pool.address)

        if (err || !poolData) {
          logger.warning(
            `${this.logPrefix}: Failed to fetch on-chain data for pool ${pool.address}`,
            err,
          )
          return null
        }

        return {
          pool,
          poolData,
          factory,
        }
      }),
    )

    const poolCodes: BalancerV3WeightedPoolCode[] = []

    for (const data of poolsWithData) {
      if (!data) continue

      const { pool, poolData, factory } = data
      const existingTracker = this.poolMap.get(pool.address)

      if (existingTracker) continue

      const patchedPoolData = poolData

      if (!patchedPoolData) {
        logger.debug(
          `${this.logPrefix}: Failed to patch on-chain data for pool ${pool.address}`,
        )
        continue
      }

      const { ...onChainData } = patchedPoolData
      const poolCore = new BalV3WeightedPoolCore(onChainData)

      this.poolMap.set(pool.address, onChainData)

      this.poolPermanentCache.add({
        address: toLowerCaseAddress(pool.address),
        vault: toLowerCaseAddress(factory.vault),
        poolType: SupportedPoolTypes.Weighted,
      })

      logger.extractorInfo(
        `BalancerV3: Pool discovered ${factory.vault} ${pool.address} ${poolData.tokens.map((t) => t.symbol).join(', ')}`,
      )

      const codes = this.getPoolCodes(poolCore, this.factory.provider)
      poolCodes.push(...codes)
    }

    return poolCodes
  }

  consoleLog(log: string) {
    logger.info(`V3-${this.client?.chain?.id}: ${log}`)
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    const poolCount = this.poolMap.size
    const validPools = Array.from(this.poolMap.values()).length

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      validPools,
      cacheSize: null,
    })
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }

  private applyReserveArrayDelta(
    poolTracker: BalV3WeightedPoolState,
    deltas: bigint[],
  ) {
    for (let i = 0; i < deltas.length; i++) {
      if (deltas[i] === undefined) continue
      poolTracker.reserves[i] = poolTracker.reserves[i] + BigInt(deltas[i])
    }
    this.poolMap.set(poolTracker.poolAddress, poolTracker)
  }

  private applyReserveIndexDelta(
    poolTracker: BalV3WeightedPoolState,
    index: number,
    delta: bigint,
  ): void {
    poolTracker.reserves[index] = poolTracker.reserves[index] + delta
    this.poolMap.set(poolTracker.poolAddress, poolTracker)
  }
}
