import {
  AddressMap,
  isSameAddress,
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph/currency'
import type {
  BalancerV2PoolCode,
  BalancerV2SupportedChainIds,
  ChainLiquidityProviders,
} from '@oogabooga/graph/router'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
  type BalV2RPool,
  type RToken,
} from '@oogabooga/graph/tines'
import type { Abi, Address } from 'abitype'
import invariant from 'tiny-invariant'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../Bex'
import type { LogFilter2 } from '../LogFilter2'
import { MemoryProfiler } from '../MemoryProfiler'
import { PermanentCache } from '../PermanentCache'
import type { TokenManager } from '../TokenManager'
import {
  BalancerV2EventAbiBase,
  type BasePoolAbi,
} from './abi/BalancerV2Event.abi'
import {
  type EventHandlerMap,
  type EventTypes,
  type FactoryBalancerV2,
  type PoolCoreMetadata,
  PoolStatus,
  type PoolSubgraphData,
  type PoolTracker,
  poolSubgraphBerachainSwapResponseSchema,
  type SupportedPoolTypes,
  type ValidOrUpdatingOrAddingPoolTracker,
  type ValidOrUpdatingPoolTracker,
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
  private readonly factoryMap: AddressMap<FactoryBalancerV2> =
    new AddressMap<FactoryBalancerV2>()
  protected readonly poolPermanentCache: PermanentCache<PoolCoreMetadata>
  private readonly _baseHandlers: EventHandlerMap<typeof BalancerV2EventAbiBase>
  private started = false
  protected readonly logPrefix: string
  protected readonly logFilter: LogFilter2
  protected readonly tokenManager: TokenManager
  protected readonly client: PublicClient
  protected readonly multicallBatchSize = 100

  protected abstract _specificHandlers: EventHandlerMap<
    TSpecificAbi,
    TCustomFields
  >
  protected abstract poolType: SupportedPoolTypes
  protected abstract queryOnChainData(
    pools: Array<{ poolAddress: Address; factory: FactoryBalancerV2 }>,
  ): SafePromise<
    AddressMap<(ConstParams & { blockNumber: number }) | undefined>
  >
  protected abstract getPoolCodes(
    core: BalV2PoolCore,
    provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>,
  ): BalancerV2PoolCode<Pool>[]
  protected abstract createPoolCore(params: ConstParams): BalV2PoolCore
  protected abstract processSpecificLog(log: Log): void

  public readonly poolMap: AddressMap<PoolTracker<TCustomFields>> =
    new AddressMap<PoolTracker<TCustomFields>>()

  private readonly memoryProfiler: MemoryProfiler

  constructor(
    client: PublicClient,
    factories: FactoryBalancerV2[],
    cacheDir: string,
    logFilter: LogFilter2,
    logPrefix: string,
    tokenManager: TokenManager,
  ) {
    this.logPrefix = logPrefix
    this.factories = factories
    this.client = client
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `${logPrefix}-${this.client.chain?.id}`,
    )
    this.tokenManager = tokenManager
    this.memoryProfiler = new MemoryProfiler(logPrefix)
    this._baseHandlers = {
      Swap: this.handleSwap.bind(this),
      PoolBalanceChanged: this.handlePoolBalanceChanged.bind(this),
    }

    for (const factory of factories) {
      this.factoryMap.set(factory.vault, factory)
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

  protected async fetchLatestPool(poolTracker: PoolTracker): Promise<void> {
    if (poolTracker.status !== PoolStatus.ValidPool) return

    poolTracker.status = PoolStatus.UpdatingPool

    const [err, batchResults] = await this.queryOnChainData([
      { poolAddress: poolTracker.address, factory: poolTracker.factory },
    ])
    const poolData = err ? undefined : batchResults.get(poolTracker.address)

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
    poolTracker.latestSnapshotBlock = poolData.blockNumber
  }

  private updatePool(core: BalV2PoolCore, poolData: ConstParams): void {
    core.updateCore(poolData)
  }

  private handleSwap(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BalancerV2EventAbiBase>['Swap']['args'],
    blockNumber: number,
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
          blockNumber,
        },
      ]
      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    const { tokens } = poolTracker.core

    const tokenInIndex = tokens.findIndex((t) =>
      isAddressEqual(t.address as Address, args.tokenIn as Address),
    )
    const tokenOutIndex = tokens.findIndex((t) =>
      isAddressEqual(t.address as Address, args.tokenOut as Address),
    )

    const indexes: number[] = []
    const deltas: bigint[] = []
    if (tokenInIndex !== -1) {
      indexes.push(tokenInIndex)
      deltas.push(args.amountIn)
    }

    if (tokenOutIndex !== -1) {
      indexes.push(tokenOutIndex)
      deltas.push(-args.amountOut)
    }

    if (indexes.length > 0) {
      poolTracker.core.applyReserveDelta(indexes, deltas)
    }
  }

  private handlePoolBalanceChanged(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<
      typeof BalancerV2EventAbiBase
    >['PoolBalanceChanged']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (!Array.isArray(poolTracker.deltaEntries)) {
        poolTracker.deltaEntries = [
          {
            blockNumber,
            deltas: [...args.deltas],
            tokens: [...args.tokens],
          },
        ]
      } else {
        poolTracker.deltaEntries.push({
          blockNumber,
          deltas: [...args.deltas],
          tokens: [...args.tokens],
        })
      }

      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    invariant(
      args.tokens.length === args.deltas.length,
      `${this.logPrefix}: Balances length does not match tokens length`,
    )
    const { tokens } = poolTracker.core

    const indexes: number[] = []
    const deltas: bigint[] = []

    for (let i = 0; i < args.tokens.length; ++i) {
      const tokenIndex = tokens.findIndex((t) =>
        isAddressEqual(t.address as Address, args.tokens[i] as Address),
      )
      if (tokenIndex !== -1) {
        indexes.push(tokenIndex)
        deltas.push(args.deltas[i])
      }
    }

    if (indexes.length !== tokens.length) {
      this.poolMap.set(poolTracker.address, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    poolTracker.core.applyReserveDelta(indexes, deltas)
  }

  protected handleSwapFeePercentageChanges(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BasePoolAbi>['SwapFeePercentageChanged']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.feeEntry = {
        blockNumber,
        fee: args.swapFeePercentage,
      }

      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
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

    const factory = this.factoryMap.get(log.address) // vault address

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

    // biome-ignore lint: this is intended
    handler(poolTracker, args as any, blockNumber)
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
      deltaEntries: [],
      swapEntries: [],
    })

    const [err, batchResults] = await this.queryOnChainData([
      { poolAddress, factory },
    ])
    const data = err ? undefined : batchResults.get(poolAddress)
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
      latestSnapshotBlock: blockNumber,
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

  private async fetchPonderPoolType(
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

  private async fetchPoolType(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): Promise<SupportedPoolTypes | undefined> {
    const poolType = await this.fetchPonderPoolType(poolAddress, factory)

    if (!poolType) {
      logger.warning(`BalancerV2: No pool found with address ${poolAddress}`)
      return
    }

    return poolType
  }

  protected patchOnChainData(
    {
      deltaEntries,
      swapEntries,
      feeEntry,
    }: Extract<PoolTracker, { status: PoolStatus.AddingPool }>,
    data: ConstParams & { blockNumber: number },
  ): (ConstParams & { blockNumber: number }) | undefined {
    const patchedData = { ...data }
    const fetchBlockNumber = data.blockNumber

    for (let i = 0; i < deltaEntries.length; ++i) {
      if (deltaEntries[i].blockNumber > fetchBlockNumber) {
        for (const [index, delta] of deltaEntries[i].deltas.entries()) {
          patchedData.reserves[index] += delta
        }
      }
    }

    // Only apply fee change if it happened after our data fetch
    if (feeEntry !== undefined && feeEntry.blockNumber > fetchBlockNumber) {
      patchedData.fee = feeEntry.fee
    }

    for (let i = 0; i < swapEntries.length; ++i) {
      if (swapEntries[i].blockNumber > fetchBlockNumber) {
        const tokenInIndex = patchedData.tokens.findIndex((t) =>
          isAddressEqual(
            t.address as Address,
            swapEntries[i].tokenIn as Address,
          ),
        )
        const tokenOutIndex = patchedData.tokens.findIndex((t) =>
          isAddressEqual(
            t.address as Address,
            swapEntries[i].tokenOut as Address,
          ),
        )

        if (tokenInIndex === -1 || tokenOutIndex === -1) {
          continue
        }

        patchedData.reserves[tokenInIndex] += swapEntries[i].amountIn
        patchedData.reserves[tokenOutIndex] -= swapEntries[i].amountOut
      }
    }

    return patchedData
  }

  private isValidCachedPoolRecord(cacheRecord: PoolCoreMetadata): boolean {
    return (
      !!cacheRecord.address &&
      !!cacheRecord.vault &&
      this.factoryMap.has(cacheRecord.vault)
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
    logger.debug(
      `BalancerV2 (ComposableStable): getPrefetchedPoolsForTokenPairs pools ${this.poolMap.values().toArray().length}`,
    )

    const tokenToPoolsIndex = new Map<string, ValidOrUpdatingPoolTracker[]>()

    const validPools = Array.from(this.poolMap.values()).filter(readyForRouting)

    for (const pool of validPools) {
      for (const token of pool.core.tokens) {
        const tokenAddr = token.address.toLowerCase()
        if (!tokenToPoolsIndex.has(tokenAddr)) {
          tokenToPoolsIndex.set(tokenAddr, [])
        }
        tokenToPoolsIndex.get(tokenAddr)!.push(pool)
      }
    }

    const uniquePoolsSet = new Set<ValidOrUpdatingPoolTracker>()

    for (const [token0, token1] of tokenPairs) {
      const token0Addr = token0.address.toLowerCase()
      const token1Addr = token1.address.toLowerCase()

      const poolsWithToken0 = tokenToPoolsIndex.get(token0Addr) || []

      for (const pool of poolsWithToken0) {
        const hasToken1 = pool.core.tokens.some(
          (t) => t.address.toLowerCase() === token1Addr,
        )
        if (hasToken1) {
          uniquePoolsSet.add(pool)
        }
      }
    }

    const prefetched = Array.from(uniquePoolsSet).flatMap(({ core, factory }) =>
      this.getPoolCodes(core, factory.provider),
    )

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

  private async queryPonderPoolsMetadata(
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
          where: { poolType: ${this.poolType}, , vault: "${toLowerCaseAddress(factory.vault)}" }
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
          'x-bearer-auth': 'ooga-booga-02-05-2025',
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

  private async queryPoolsMetadata(
    factory: FactoryBalancerV2,
  ): SafePromise<PoolSubgraphData[]> {
    let pools: PoolSubgraphData[] = []

    const [err, poolsData] = await this.queryPonderPoolsMetadata(factory)

    if (err) return safeError(err)

    pools = poolsData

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
        core.tokens
          .filter(
            (t) =>
              !isSameAddress(
                t.address as Address,
                BalV2PoolCore.getPoolAddress(core.poolId),
              ),
          )
          .forEach((t) => {
            add(t)
          })
      })
  }

  protected getPoolTracker(poolAddress: Address): PoolTracker | undefined {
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
    this.addPools(
      cachedRecords.reduce<
        {
          poolCoreMetadata: PoolCoreMetadata
          factory: FactoryBalancerV2
        }[]
      >((acc, r) => {
        const addressLower = r.address.toLowerCase()
        if (this.isValidCachedPoolRecord(r) && !cachedPools.has(addressLower)) {
          cachedPools.add(addressLower)
          acc.push({
            poolCoreMetadata: r,
            factory: this.factoryMap.get(r.vault)!,
          })
        }
        return acc
      }, []),
    )

    logger.info(
      `${this.logPrefix}: ${cachedPools.size} pools were taken from cache`,
    )
    logger.extractorInfo(
      `${this.logPrefix}: BalancerV2Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.poolMap.size} pools)`,
    )
    this.started = true
  }

  private async addPools(
    pools: {
      poolCoreMetadata: PoolCoreMetadata
      factory: FactoryBalancerV2
    }[],
  ) {
    const poolsToAdd: {
      poolCoreMetadata: PoolCoreMetadata
      factory: FactoryBalancerV2
    }[] = []

    pools
      .map((p) => ({
        poolTracker: this.getPoolTracker(p.poolCoreMetadata.address),
        ...p,
      }))
      .forEach(({ poolTracker, poolCoreMetadata, factory }) => {
        if (
          !poolTracker ||
          PoolStatus.NoPool === poolTracker.status ||
          PoolStatus.IgnorePool === poolTracker.status
        ) {
          poolsToAdd.push({
            poolCoreMetadata,
            factory,
          })
          this.poolMap.set(poolCoreMetadata.address, {
            status: PoolStatus.AddingPool,
            factory,
            address: poolCoreMetadata.address,
            deltaEntries: [],
            swapEntries: [],
          })
        }
      })

    const [poolOnChainDataErr, poolsResultsMap] = await this.queryOnChainData(
      poolsToAdd.map((p) => ({
        poolAddress: p.poolCoreMetadata.address,
        factory: p.factory,
      })),
    )

    if (poolOnChainDataErr) {
      logger.warning(
        `${this.logPrefix}: Pool error on addPools`,
        poolOnChainDataErr,
      )
      return
    }

    if (!poolsResultsMap.size) {
      logger.warning(`${this.logPrefix}: No pools found on addPools`, undefined)
      return
    }

    poolsResultsMap.values().forEach((poolData, index) => {
      if (!poolData) return
      const { blockNumber: latestBlock, ...onChainData } = poolData

      const poolTracker = this.getPoolTracker(
        poolsToAdd[index].poolCoreMetadata.address,
      )
      if (poolTracker?.status !== PoolStatus.AddingPool) return

      this.poolMap.set(poolTracker.address, {
        status: PoolStatus.ValidPool,
        latestSnapshotBlock: latestBlock,
        core: this.createPoolCore(onChainData as unknown as ConstParams),
        factory: poolTracker.factory,
        address: poolTracker.address,
      })
      this.poolPermanentCache.add({
        vault: toLowerCaseAddress(poolTracker.factory.vault),
        address: toLowerCaseAddress(poolTracker.address),
        poolType: this.poolType,
      })

      logger.extractorInfo(
        `BalancerV2: Pool added from cache ${this.poolType} ${poolTracker.address} ${onChainData.tokens.map((t) => t.symbol).join(', ')} ${this.poolType}`,
      )
    })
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

    const tokenToPoolsIndex = new AddressMap<
      Array<{
        poolMetadata: PoolSubgraphData
        factory: FactoryBalancerV2
      }>
    >()

    for (const { poolsMetadataResult, factory } of allPoolsMetadata) {
      if (!this.factoryMap.has(factory.vault)) continue

      for (const poolMetadata of poolsMetadataResult[1]!) {
        for (const token of poolMetadata.tokens) {
          if (!tokenToPoolsIndex.has(token.address)) {
            tokenToPoolsIndex.set(token.address, [])
          }
          tokenToPoolsIndex.get(token.address)!.push({
            poolMetadata,
            factory,
          })
        }
      }
    }

    const eligiblePoolsMap = new AddressMap<{
      poolMetadata: PoolSubgraphData
      factory: FactoryBalancerV2
    }>()

    for (const [token0, token1] of tokenPairs) {
      const poolsWithToken0 = tokenToPoolsIndex.get(token0.address) || []

      for (const poolEntry of poolsWithToken0) {
        const hasToken1 = poolEntry.poolMetadata.tokens.some(({ address }) =>
          isAddressEqual(address, token1.address),
        )
        if (hasToken1) {
          if (!eligiblePoolsMap.has(poolEntry.poolMetadata.address)) {
            eligiblePoolsMap.set(poolEntry.poolMetadata.address, poolEntry)
            logger.debug(
              `BalancerV2 (ComposableStable): getFetchingPoolsForTokenPairs eligible pool ${poolEntry.poolMetadata.address} for ${poolEntry.factory.provider}`,
            )
          }
        }
      }
    }
    const eligiblePoolsMetadata = Array.from(eligiblePoolsMap.values())

    eligiblePoolsMetadata.forEach(({ poolMetadata, factory }) => {
      this.poolMap.set(poolMetadata.address, {
        status: PoolStatus.AddingPool,
        address: poolMetadata.address,
        swapEntries: [],
        deltaEntries: [],
        factory,
      })
    })

    const poolsToFetch = eligiblePoolsMetadata.map(
      ({ poolMetadata, factory }) => ({
        poolAddress: poolMetadata.address,
        factory,
      }),
    )

    const [batchErr, batchResults] = await this.queryOnChainData(poolsToFetch)

    if (batchErr) {
      logger.warning(
        `${this.logPrefix}: Batch query error on getFetchingPoolsForTokenPairs`,
        batchErr,
      )
      eligiblePoolsMetadata.forEach(({ poolMetadata }) => {
        this.poolMap.set(poolMetadata.address, {
          status: PoolStatus.NoPool,
        })
      })
      return []
    }

    const poolsWithData = eligiblePoolsMetadata.map(
      ({ poolMetadata, factory }) => {
        const poolData = batchResults.get(poolMetadata.address)

        if (!poolData) {
          logger.warning(
            `${this.logPrefix}: Pool error-${poolMetadata.address} on getFetchingPoolsForTokenPairs`,
            undefined,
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
      },
    )

    const poolTrackers = poolsWithData
      .filter((pwd) => !!pwd)
      .map(({ poolMetadata, poolData, factory }) => {
        const existingPoolTracker = this.getPoolTracker(poolMetadata.address)
        if (existingPoolTracker?.status !== PoolStatus.AddingPool) {
          return null
        }
        const { blockNumber: latestBlock, ...onChainData } = poolData
        const core = this.createPoolCore(onChainData as unknown as ConstParams)

        const poolTracker: ValidOrUpdatingPoolTracker = {
          core,
          factory,
          address: poolMetadata.address,
          latestSnapshotBlock: latestBlock,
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

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size)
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
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
