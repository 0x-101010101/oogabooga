import {
  type SafePromise,
  parseHex,
  reliableFetchJson,
  safeError,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { ChainId, LiquidityProviders, type Token } from '@oogabooga/graph'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
  type BalV2RPool,
  type RToken,
} from '@oogabooga/graph/tines'
import type { Abi, Address } from 'abitype'
import type { EventType } from 'src'
import type { LogFilter2 } from 'src/LogFilter2'
import { MultiCallAggregator } from 'src/MulticallAggregator'
import { PermanentCache } from 'src/PermanentCache'
import { TokenManager } from 'src/TokenManager'
import invariant from 'tiny-invariant'
import { type Log, type PublicClient, decodeEventLog } from 'viem'
import type { BalancerV2PoolCode } from '../../../graph/dist/router/pool-codes/balancerV2/BalancerV2Pool'
import {
  BalancerV2EventAbiBase,
  type BasePoolAbi,
} from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import {
  type EventHandlerMap,
  type EventTypes,
  type FactoryBalancerV2,
  type PoolCoreMetadata,
  PoolStatus,
  type PoolSubgraphData,
  type PoolTracker,
  type SupportedPoolTypes,
  type ValidOrUpdatingOrAddingPoolTracker,
  type ValidOrUpdatingPoolTracker,
  poolSubgraphBerachainSwapResponseSchema,
  poolSubgraphDataResponseSchema,
} from './types'

function readyForRouting(
  poolTracker?: PoolTracker,
): poolTracker is ValidOrUpdatingPoolTracker {
  return (
    poolTracker?.status === PoolStatus.ValidPool ||
    poolTracker?.status === PoolStatus.UpdatingPool
  )
}

export abstract class BalancerV2ExtractorPoolBase<
  TSpecificAbi extends Abi,
  ConstParams extends BalV2PoolConstructorParams,
  Pool extends BalV2RPool<BalV2PoolCore>,
  TCustomFields = Record<never, never>,
> {
  private readonly factories: FactoryBalancerV2[]
  private readonly factoryMap: Map<Address, FactoryBalancerV2> = new Map()
  private readonly poolPermanentCache: PermanentCache<PoolCoreMetadata>
  private readonly _baseHandlers: EventHandlerMap<typeof BalancerV2EventAbiBase>
  private started = false
  protected readonly logPrefix: string
  protected readonly logFilter: LogFilter2
  protected readonly tokenManager: TokenManager
  protected readonly multiCallAggregator: MultiCallAggregator

  protected abstract _specificHandlers: EventHandlerMap<
    TSpecificAbi,
    TCustomFields
  >
  protected abstract poolType: SupportedPoolTypes
  protected abstract queryOnChainData(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): SafePromise<(ConstParams & { blockNumber: number }) | undefined>
  protected abstract getPoolCodes(
    core: BalV2PoolCore,
    provider: LiquidityProviders,
  ): BalancerV2PoolCode<Pool>[]
  protected abstract createPoolCore(params: ConstParams): BalV2PoolCore
  protected abstract processSpecificLog(log: Log): void

  public readonly poolMap: Map<Address, PoolTracker<TCustomFields>> = new Map()

  constructor(
    client: PublicClient,
    factories: FactoryBalancerV2[],
    cacheDir: string,
    logFilter: LogFilter2,
    logPrefix: string,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.logPrefix = logPrefix
    this.factories = factories
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `${logPrefix}-${this.multiCallAggregator.chainId}`,
    )
    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `${logPrefix}Tokens-${this.multiCallAggregator.chainId}`,
      )
    this._baseHandlers = {
      Swap: this.handleSwap.bind(this),
      PoolBalanceChanged: this.handlePoolBalanceChanged.bind(this),
    }

    for (const factory of factories) {
      this.factoryMap.set(toLowerCaseAddress(factory.vault), factory)
    }

    this.logFilter = logFilter
    logFilter.addFilter(BalancerV2EventAbiBase, (logs) => {
      logger.debug(`Filtered ${logs?.length} logs`)
      if (!logs) {
        logger.warning(`${logPrefix}: Log collecting failed. Pools refetching`)
        return this.fetchLatestPools()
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
        `${logPrefix}: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  get isStarted() {
    return this.started
  }

  private async fetchLatestPools() {
    await Promise.all(
      Array.from(this.poolMap.values()).map(async (poolTracker) =>
        this.fetchLatestPool(poolTracker),
      ),
    )
  }

  async updatePoolReserves() {
    // Repeat every minute
    await Bun.sleep(60_000)

    const pools = this.poolMap
      .values()
      .filter((p) => p.status === PoolStatus.ValidPool)
      .toArray()
    const contracts = pools
      .map((pool) => {
        if (pool.status !== PoolStatus.ValidPool) {
          return
        }
        return {
          abi: BALANCERV2_VAULT_ABI,
          address: pool.core.vault,
          functionName: 'getPoolTokens',
          args: [pool.core.poolId],
        }
      })
      .filter((x) => x !== undefined)

    logger.info(
      `Updating balv2 pool reserves ${this.poolType} ${contracts.length}/${this.poolMap.size}`,
      this.poolMap.values(),
    )

    invariant(
      pools.length === contracts.length,
      'Pool and contract lengths do not match',
    )

    const poolReserves = await this.multiCallAggregator.client.multicall({
      allowFailure: false,
      contracts: contracts,
    })

    for (const x of _.zip(pools, poolReserves)) {
      const [pool, [_, res]] = x

      if (pool.status !== PoolStatus.ValidPool) {
        continue
      }

      pool.core.updateReserves(res as unknown as bigint[])
    }

    this.updatePoolReserves()
  }

  protected async fetchLatestPool(poolTracker: PoolTracker): Promise<void> {
    if (poolTracker.status !== PoolStatus.ValidPool) return

    poolTracker.status = PoolStatus.UpdatingPool

    const [err, poolData] = await this.queryOnChainData(
      poolTracker.address,
      poolTracker.factory,
    )

    // Fail-silent - log error and continue. Can try again on next iteration
    if (err) {
      return logger.error(
        `${this.logPrefix}: Error updating pool data-${poolTracker.address}`,
        err,
      )
    }

    if (!poolData) {
      return logger.warning(
        `${this.logPrefix}: Pool not found-${poolTracker.address} on fetchLatestPool`,
        undefined,
      )
    }

    if (poolTracker.status !== PoolStatus.UpdatingPool) return

    this.updatePool(poolTracker.core, poolData)

    poolTracker.status = PoolStatus.ValidPool
  }

  private updatePool(core: BalV2PoolCore, poolData: ConstParams): void {
    core.updateCore(poolData)
  }

  private handleSwap(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.swapEntries = [
        // we can add them as simply tokens/deltas pair because we don't know the token indexes. Core is being created in the meantime
        ...poolTracker.swapEntries,
        {
          tokenIn: args.tokenIn,
          tokenOut: args.tokenOut,
          amountIn: args.amountIn,
          amountOut: args.amountOut,
        },
      ]

      return
    }

    const { tokens } = poolTracker.core

    const tokenInIndex = tokens.findIndex(
      (t) =>
        toLowerCaseAddress(t.address as Address) ===
        toLowerCaseAddress(args.tokenIn as Address),
    )
    const tokenOutIndex = tokens.findIndex(
      (t) =>
        toLowerCaseAddress(t.address as Address) ===
        toLowerCaseAddress(args.tokenOut as Address),
    )

    if (tokenInIndex !== -1) {
      poolTracker.core.applyReserveDelta(tokenInIndex, args.amountIn)
    }

    if (tokenOutIndex !== -1) {
      poolTracker.core.applyReserveDelta(tokenOutIndex, -args.amountOut)
    }
  }

  private handlePoolBalanceChanged(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<
      typeof BalancerV2EventAbiBase
    >['PoolBalanceChanged']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (!poolTracker.deltas.length && !poolTracker.tokens.length) {
        poolTracker.deltas = args.deltas as bigint[]
        poolTracker.tokens = args.tokens as Address[]
      } else {
        for (let i = 0; i < args.deltas.length; ++i) {
          poolTracker.deltas[i] += args.deltas[i] as bigint
        }
      }

      return
    }

    const poolTokenIndex = args.tokens.findIndex(
      (t) => toLowerCaseAddress(t) === toLowerCaseAddress(poolTracker.address),
    )

    invariant(
      args.tokens.length === args.deltas.length,
      `${this.logPrefix}: Balances length does not match tokens length`,
    )

    const tokensWithoutPoolToken = [...args.tokens]
    const deltasWithoutPoolTokenBalance = [...args.deltas]

    if (poolTokenIndex !== -1) {
      tokensWithoutPoolToken.splice(poolTokenIndex, 1)
      deltasWithoutPoolTokenBalance.splice(poolTokenIndex, 1)
    }

    const { tokens } = poolTracker.core

    const tokenIndexes = tokensWithoutPoolToken
      .map((argToken) =>
        tokens.findIndex(
          (t) =>
            toLowerCaseAddress(t.address as Address) ===
            toLowerCaseAddress(argToken as Address),
        ),
      )
      .filter((i) => i !== -1)

    if (tokenIndexes.length !== tokens.length) {
      this.poolMap.set(poolTracker.address, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    for (let i = 0; i < tokenIndexes.length; ++i) {
      poolTracker.core.applyReserveDelta(
        tokenIndexes[i],
        deltasWithoutPoolTokenBalance[i],
      )
    }
  }

  protected handleSwapFeePercentageChanges(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BasePoolAbi>['SwapFeePercentageChanged']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.fee = args.swapFeePercentage
      return
    }

    poolTracker.core.updateFee(args.swapFeePercentage)
  }

  processLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: BalancerV2EventAbiBase,
      data: log.data,
      topics: log.topics,
    })

    if (log.blockNumber === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })

      return 'eventUnknown'
    }

    const factory = this.factoryMap.get(toLowerCaseAddress(log.address)) // vault address

    logger.debug(`Factory: ${factory?.provider} ${log.address}`)
    if (!factory) {
      return 'eventIgnore'
    }

    const poolAddress = BalV2PoolCore.getPoolAddress(args.poolId)
    logger.debug(`PoolAddress: ${poolAddress}`)

    const poolTracker = this.getPoolTracker(poolAddress)
    const blockNumber = Number(log.blockNumber)

    if (!poolTracker || poolTracker.status === PoolStatus.NoPool) {
      this.addPoolByLog(poolAddress, factory, blockNumber)
      return 'eventUnknown'
    }

    if (poolTracker && log.removed) {
      this.fetchLatestPool(poolTracker)
      return 'eventRemoved'
    }

    if (poolTracker.status === PoolStatus.IgnorePool) {
      return 'eventIgnore'
    }

    const handler = this._baseHandlers[eventName]

    if (!handler) {
      return 'eventUnknown'
    }

    handler(poolTracker, args as any)
    return 'eventKnown'
  }

  private async addPoolByLog(
    poolAddress: Address,
    factory: FactoryBalancerV2,
    blockNumber: number,
  ) {
    let poolTracker = this.getPoolTracker(poolAddress)

    if (poolTracker?.status === PoolStatus.AddingPool) return

    const poolType = await this.fetchPoolType(poolAddress, factory)

    logger.debug(
      `PoolType: ${poolType} ${this.poolType} ${poolType !== this.poolType}`,
    )

    if (poolType !== this.poolType) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    this.poolMap.set(poolAddress, {
      status: PoolStatus.AddingPool,
      factory,
      address: poolAddress,
      tokens: new Array<Address>(),
      deltas: new Array<bigint>(),
      swapEntries: new Array<
        Omit<
          EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
          'poolId'
        >
      >(),
    })

    const [err, data] = await this.queryOnChainData(poolAddress, factory)
    logger.debug(`Query on chain: ${err}`)

    poolTracker = this.getPoolTracker(poolAddress) // fetch pool tracker again in case some events have been processed in the meantime

    logger.debug(`PoolTracker: ${poolTracker?.status}`)
    if (!poolTracker || poolTracker.status !== PoolStatus.AddingPool) return

    if (err || !data) {
      return
    }

    const patchedData = this.patchOnChainData(poolTracker, data)
    logger.debug(`Patched data on chain: ${err} ${data}`)

    if (!patchedData) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    const poolCore = this.createPoolCore(patchedData)

    if (!poolCore) {
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    this.poolMap.set(poolAddress, {
      status: PoolStatus.ValidPool,
      latestBlock: blockNumber,
      address: poolAddress,
      core: poolCore,
      factory,
    })

    this.poolPermanentCache.add({
      address: toLowerCaseAddress(poolAddress),
      vault: toLowerCaseAddress(factory.vault),
      poolType,
    })

    logger.extractorInfo(
      `BalancerV2: Pool added by log ${factory.provider} ${poolAddress} ${poolCore.tokens.map((t) => t.symbol).join(', ')}`,
    )
  }

  private async fetchBerachainSwapPoolType(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): Promise<SupportedPoolTypes | undefined> {
    const [err, res] = await reliableFetchJson(
      poolSubgraphBerachainSwapResponseSchema,
      new Request(factory.subgraphUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `{
            balancerFactoryPoolCreations(where: {address: "${toLowerCaseAddress(poolAddress)}"}) {
              items {
                id
                poolType
                address
                balancerPoolTokens {
                  items {
                    address
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }`,
        }),
      }),
    )

    if (err) {
      logger.error(
        `BalancerV2: Failed to fetch pool type for ${poolAddress}`,
        err,
      )
      return
    }

    return res.data.balancerFactoryPoolCreations.items[0]?.poolType as
      | SupportedPoolTypes
      | undefined
  }

  private async fetchBalancerGraphPoolType(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): Promise<SupportedPoolTypes | undefined> {
    const [err, res] = await reliableFetchJson(
      poolSubgraphDataResponseSchema,
      new Request(factory.subgraphUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `{
              pools(where: {address: "${toLowerCaseAddress(poolAddress)}"}) {
                id
                address
                poolType
                tokens {
                  address
                }
              }
            }`,
        }),
      }),
    )

    if (err) {
      logger.error(
        `BalancerV2: Failed to fetch pool type for ${poolAddress}`,
        err,
      )
      return
    }

    return res.data.pools[0]?.poolType as SupportedPoolTypes | undefined
  }

  private async fetchPoolType(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): Promise<SupportedPoolTypes | undefined> {
    let poolType: SupportedPoolTypes | undefined

    // temporary fix for self hosted Berachain Swap subgraph in ponder
    if (
      this.multiCallAggregator.chainId === ChainId.BERACHAIN &&
      (factory.provider === LiquidityProviders.BerachainSwapComposableStable ||
        factory.provider === LiquidityProviders.BerachainSwapWeighted)
    ) {
      poolType = await this.fetchBerachainSwapPoolType(poolAddress, factory)
    } else {
      poolType = await this.fetchBalancerGraphPoolType(poolAddress, factory)
    }

    if (!poolType) {
      logger.warning(`BalancerV2: No pool found with address ${poolAddress}`)
      return
    }

    return poolType
  }

  private patchOnChainData(
    {
      deltas,
      swapEntries,
      fee,
    }: Extract<PoolTracker, { status: PoolStatus.AddingPool }>,
    data: ConstParams,
  ): ConstParams | undefined {
    const patchedData = { ...data }
    for (let i = 0; i < deltas.length; ++i) {
      patchedData.reserves[i] += deltas[i]
    }

    if (fee !== undefined) {
      data.fee = fee
    }

    for (let i = 0; i < swapEntries.length; ++i) {
      const tokenInIndex = patchedData.tokens.findIndex(
        (t) =>
          toLowerCaseAddress(t.address as Address) ===
          toLowerCaseAddress(swapEntries[i].tokenIn),
      )
      const tokenOutIndex = patchedData.tokens.findIndex(
        (t) =>
          toLowerCaseAddress(t.address as Address) ===
          toLowerCaseAddress(swapEntries[i].tokenOut),
      )

      if (tokenInIndex === -1 || tokenOutIndex === -1) {
        return
      }

      patchedData.reserves[tokenInIndex] += swapEntries[i].amountIn
      patchedData.reserves[tokenOutIndex] -= swapEntries[i].amountOut
    }
    return patchedData
  }

  private isValidCachedPoolRecord(cacheRecord: PoolCoreMetadata): boolean {
    return (
      !!cacheRecord.address &&
      !!cacheRecord.vault &&
      this.factoryMap.has(toLowerCaseAddress(cacheRecord.vault))
    )
  }

  // Assumes the tokens are unique
  public getPoolsForTokens(tokens: Token[]): {
    prefetched: BalancerV2PoolCode<Pool>[]
    fetching: Promise<BalancerV2PoolCode<Pool>[]>
  } {
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  private getPrefetchedPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): BalancerV2PoolCode<Pool>[] {
    let prefetched: BalancerV2PoolCode<Pool>[] = []

    logger.debug(
      `BalancerV2 (ComposableStable): getPrefetchedPoolsForTokenPairs pools ${this.poolMap.values().toArray().length}`,
    )
    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]
      const pools = Array.from(this.poolMap.values())
        .filter(readyForRouting)
        .filter(({ core }) => {
          core.tokens.find(
            (t) =>
              toLowerCaseAddress(t.address as Address) ===
              toLowerCaseAddress(token0.address),
          ) &&
            core.tokens.find(
              (t) =>
                toLowerCaseAddress(t.address as Address) ===
                toLowerCaseAddress(token1.address),
            )
        })
        .flatMap(({ core, factory }) =>
          this.getPoolCodes(core, factory.provider),
        )
      prefetched = prefetched.concat(pools)
    }

    logger.debug(
      `BalancerV2 (ComposableStable): getPrefetchedPoolsForTokenPairs eligible pools pools ${prefetched.length}`,
    )

    return prefetched
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: BalancerV2PoolCode<Pool>[]
    fetching: Promise<BalancerV2PoolCode<Pool>[]>
  } {
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  private async queryBerachainSwapPoolsMetadata(
    factory: FactoryBalancerV2,
  ): SafePromise<PoolSubgraphData[]> {
    const pools: PoolSubgraphData[] = []
    let hasNextPage = true
    let endCursor: string | null = null
    while (hasNextPage) {
      const queryString = `{
        balancerFactoryPoolCreations(
          limit: 1000,
          ${endCursor ? `after: "${endCursor}",` : ''}
          where: { poolType: ${this.poolType} }
        ) {
          items {
            id
            poolType
            address
            balancerPoolTokens {
              items {
                address
              }
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }`

      const request: Request = new Request(factory.subgraphUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: queryString,
        }),
      })

      const [err, res] = await reliableFetchJson(
        poolSubgraphBerachainSwapResponseSchema,
        request,
      )

      if (err) return safeError(err)

      pools.push(
        ...res.data.balancerFactoryPoolCreations.items.map((poolMetadata) => ({
          address: poolMetadata.address,
          poolType: poolMetadata.poolType as SupportedPoolTypes,
          id: poolMetadata.id,
          tokens: poolMetadata.balancerPoolTokens.items,
        })),
      )

      endCursor = res.data.balancerFactoryPoolCreations.pageInfo.endCursor
      hasNextPage = res.data.balancerFactoryPoolCreations.pageInfo.hasNextPage
    }

    return safeResult(pools)
  }

  private async queryBalancerGraphPoolsMetadata(
    factory: FactoryBalancerV2,
  ): SafePromise<PoolSubgraphData[]> {
    const pools: PoolSubgraphData[] = []
    let curr = 0

    while (true) {
      const request = new Request(factory.subgraphUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `{
            pools(first: 1000, skip: ${curr}, where: {poolType: "${this.poolType}"}) {
              id
              address
              poolType
              tokens {
                address
              }
            }
          }`,
        }),
      })

      const [err, res] = await reliableFetchJson(
        poolSubgraphDataResponseSchema,
        request,
      )

      if (err) return safeError(err)
      pools.push(
        ...res.data.pools.map((poolMetadata) => ({
          ...poolMetadata,
          poolType: poolMetadata.poolType as SupportedPoolTypes,
          id: parseHex(poolMetadata.id),
        })),
      )
      if (res.data.pools.length < 1000) {
        break
      }

      curr += 1000
    }

    return safeResult(pools)
  }

  private async queryPoolsMetadata(
    factory: FactoryBalancerV2,
  ): SafePromise<PoolSubgraphData[]> {
    let pools: PoolSubgraphData[] = []

    // temporary fix for self hosted Berachain Swap subgraph in ponder
    if (
      this.multiCallAggregator.chainId === ChainId.BERACHAIN &&
      (factory.provider === LiquidityProviders.BerachainSwapComposableStable ||
        factory.provider === LiquidityProviders.BerachainSwapWeighted)
    ) {
      const [err, poolsData] =
        await this.queryBerachainSwapPoolsMetadata(factory)

      if (err) return safeError(err)

      pools = poolsData
    } else {
      const [err, poolsData] =
        await this.queryBalancerGraphPoolsMetadata(factory)

      if (err) return safeError(err)

      pools = poolsData
    }

    return safeResult(pools)
  }

  public getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) ?? 0
      tokenMap.set(token as Token, num + 1)
    }

    Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .forEach(({ core }) => {
        core.tokens.forEach((t) => add(t))
      })
  }

  private getPoolTracker(poolAddress: Address): PoolTracker | undefined {
    return this.poolMap.get(poolAddress)
  }
  async start() {
    logger.debug(`Debugging is enabled`)
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    // Add cached pools to watching
    const cachedPools: Set<string> = new Set()
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const promises = cachedRecords.map(async (r) => {
      if (this.isValidCachedPoolRecord(r)) {
        if (cachedPools.has(r.address.toLowerCase())) return
        cachedPools.add(r.address.toLowerCase())
        try {
          await this.addPool(
            r,
            this.factoryMap.get(toLowerCaseAddress(r.vault))!,
          )
        } catch (e) {
          logger.extractorError(
            `${this.logPrefix}: Pool ${r.address} reading from cache failed`,
            e,
          )
          return
        }
      }
    })

    logger.info(
      `${this.logPrefix}: ${cachedPools.size} pools were taken from cache`,
    )
    await Promise.allSettled(promises)
    logger.extractorInfo(
      `${this.logPrefix}: BalancerV2Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.poolMap.size} pools)`,
    )
    this.started = true

    // this.updatePoolReserves()
  }

  private async addPool(
    poolCoreMetadata: PoolCoreMetadata,
    factory: FactoryBalancerV2,
  ) {
    let poolTracker = this.getPoolTracker(poolCoreMetadata.address)

    if (
      poolTracker &&
      ![PoolStatus.NoPool, PoolStatus.IgnorePool].includes(poolTracker.status)
    ) {
      return
    }

    this.poolMap.set(poolCoreMetadata.address, {
      status: PoolStatus.AddingPool,
      factory,
      address: poolCoreMetadata.address,
      tokens: new Array<Address>(),
      deltas: new Array<bigint>(),
      swapEntries: new Array<
        Omit<
          EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
          'poolId'
        >
      >(),
    })

    const [poolOnChainDataErr, poolOnChainData] = await this.queryOnChainData(
      poolCoreMetadata.address,
      factory,
    )

    if (poolOnChainDataErr) {
      logger.warning(
        `${this.logPrefix}: Pool error-${poolCoreMetadata.address} on addPool`,
        poolOnChainDataErr,
      )
      return
    }

    if (!poolOnChainData) {
      logger.warning(
        `${this.logPrefix}: Pool not found-${poolCoreMetadata.address} on addPool`,
        undefined,
      )
      return
    }

    const { blockNumber: latestBlock, ...onChainData } = poolOnChainData

    poolTracker = this.getPoolTracker(poolCoreMetadata.address)

    if (poolTracker?.status !== PoolStatus.AddingPool) return

    this.poolMap.set(poolCoreMetadata.address, {
      status: PoolStatus.ValidPool,
      latestBlock,
      core: this.createPoolCore(onChainData as unknown as ConstParams),
      factory,
      address: poolCoreMetadata.address,
    })
    this.poolPermanentCache.add({
      vault: toLowerCaseAddress(factory.vault),
      address: toLowerCaseAddress(poolCoreMetadata.address),
      poolType: poolCoreMetadata.poolType,
    })

    logger.extractorInfo(
      `BalancerV2: Pool added from cache ${poolCoreMetadata.poolType} ${poolCoreMetadata.address} ${onChainData.tokens.map((t) => t.symbol).join(', ')} ${poolCoreMetadata.poolType}`,
    )
  }

  private async getFetchingPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): Promise<BalancerV2PoolCode<Pool>[]> {
    const allPoolsMetadata = await Promise.all(
      this.factories.map(async (factory) => {
        const poolsMetadataResult = await this.queryPoolsMetadata(factory)

        return {
          factory,
          poolsMetadataResult,
        }
      }),
    )

    for (const { poolsMetadataResult, factory } of allPoolsMetadata) {
      if (poolsMetadataResult[0]) {
        logger.debug(
          `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs fetch error ${poolsMetadataResult[0]}`,
        )
        throw poolsMetadataResult[0]
      }
      logger.debug(
        `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs fetched ${poolsMetadataResult[1].length} for ${factory.provider}`,
      )
    }

    const eligiblePoolsMetadata: {
      poolMetadata: PoolSubgraphData
      factory: FactoryBalancerV2
    }[] = []
    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]

      for (const { poolsMetadataResult, factory } of allPoolsMetadata) {
        for (const poolMetadata of poolsMetadataResult[1]!) {
          if (
            poolMetadata.tokens.some(
              ({ address }) => address === toLowerCaseAddress(token0.address),
            ) &&
            poolMetadata.tokens.some(
              ({ address }) => address === toLowerCaseAddress(token1.address),
            ) &&
            this.factoryMap.has(toLowerCaseAddress(factory.vault))
          ) {
            eligiblePoolsMetadata.push({
              poolMetadata,
              factory,
            })
            logger.debug(
              `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs eligible pool ${poolMetadata.address} for ${factory.provider}`,
            )
          }
        }
      }
    }

    eligiblePoolsMetadata.forEach(({ poolMetadata, factory }) => {
      this.poolMap.set(poolMetadata.address, {
        status: PoolStatus.AddingPool,
        address: poolMetadata.address,
        swapEntries: [],
        deltas: [],
        tokens: [],
        factory,
      })
    })

    const poolsWithData = await Promise.all(
      eligiblePoolsMetadata.map(async ({ poolMetadata, factory }) => {
        const [err, poolData] = await this.queryOnChainData(
          poolMetadata.address,
          factory,
        )
        if (err || !poolData) {
          logger.warning(
            `${this.logPrefix}: Pool error-${poolMetadata.address} on getFetchingPoolsForTokenPairs`,
            err,
          )
          this.poolMap.set(poolMetadata.address, {
            status: PoolStatus.NoPool,
          })
          return null
        }

        logger.debug(
          `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs successfully fetched on chain data for ${poolMetadata.address} for ${factory.provider}`,
        )
        return {
          poolMetadata,
          poolData,
          factory,
        }
      }),
    )

    const poolTrackers = poolsWithData
      .filter((pwd) => !!pwd)
      .map(({ poolMetadata, poolData, factory }) => {
        const existingPoolTracker = this.getPoolTracker(poolMetadata.address)
        if (existingPoolTracker?.status !== PoolStatus.AddingPool) return
        const { blockNumber: latestBlock, ...onChainData } = poolData
        const core = this.createPoolCore(onChainData as unknown as ConstParams)

        const poolTracker: ValidOrUpdatingPoolTracker = {
          core,
          factory,
          address: poolMetadata.address,
          latestBlock,
          status: PoolStatus.ValidPool,
        }

        this.poolMap.set(poolMetadata.address, poolTracker)

        this.poolPermanentCache.add({
          address: toLowerCaseAddress(poolMetadata.address),
          vault: toLowerCaseAddress(factory.vault),
          poolType: poolMetadata.poolType,
        })
        logger.extractorInfo(
          `BalancerV2: Pool discovered ${factory.provider} ${poolMetadata.address} ${poolData.tokens.map((t) => t.symbol).join(', ')}`,
        )

        return poolTracker
      })
      .filter((pt) => !!pt)

    logger.debug(
      `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs valid poolTrackes: ${poolTrackers.length}`,
    )
    return poolTrackers.flatMap(({ core, factory }) =>
      this.getPoolCodes(core, factory.provider),
    )
  }

  getCurrentPoolCodes(): BalancerV2PoolCode<Pool>[] {
    return Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .map(({ core, factory }) => {
        return this.getPoolCodes(core, factory.provider)
      })
      .filter((p) => !!p)
      .flat()
  }
}
