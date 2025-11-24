import {
  AddressMap,
  loopInterval,
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { CurveStableSupportedChainIds } from '@oogabooga/graph'
import { containsToken, type Token } from '@oogabooga/graph/currency'
import {
  type ChainLiquidityProviders,
  CurveStablePoolCode,
} from '@oogabooga/graph/router'
import { CurveAssetType, CurveStablePoolCore } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import invariant from 'tiny-invariant'
import {
  decodeEventLog,
  erc20Abi,
  isAddressEqual,
  type Log,
  type PublicClient,
  type ReadContractReturnType,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '..'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { OBReaderAbi } from '../OBReader.abi'
import { CURVE_STABLE_POOL_NG_FACTORY_ABI } from './abis/CurveStablePoolNGFactory.abi'
import {
  curveStablePoolNGEvents,
  curveStablePoolNGFactoryEvents,
} from './CurveEvents'
import { CURVE_STABLE_POOL_NG_ABI } from './CurveStablePool.abi'
import type { EventTypes } from './types'

export type FactoryCurveStable = {
  stablePoolFactory: Address
  ratesPollingInterval: number
  balancePollingInterval: number
  liquidityProvider: ChainLiquidityProviders<CurveStableSupportedChainIds>
  buyGasCost: number
  sellGasCost: number
}

enum PoolStatus {
  ValidPool = 'ValidPool',
  IgnorePool = 'IgnorePool',
}

export type CurveStablePoolState = {
  status: PoolStatus
  latestSnapshotBlock: number
  core: CurveStablePoolCore
  containsRebasingTokens: boolean
}

const isSupportedPool = (
  poolData: ReadContractReturnType<
    typeof OBReaderAbi,
    'getCurveStableNGPoolByAddress'
  >,
) => {
  return (
    !poolData.isMeta &&
    poolData.poolAssetTypes.every(
      (type) =>
        type === CurveAssetType.Standard ||
        type === CurveAssetType.Oracle ||
        type === CurveAssetType.Rebasing ||
        type === CurveAssetType.ERC4626,
    )
  )
}

export class CurveStableExtractor {
  readonly client: PublicClient
  readonly factory: FactoryCurveStable
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  // Key is the pool address
  pools = new AddressMap<CurveStablePoolState>()
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('CurveStableExtractor')

  constructor(
    client: PublicClient,
    factory: FactoryCurveStable,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
    readonly OBReader: Address,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter(
      [...curveStablePoolNGEvents, ...curveStablePoolNGFactoryEvents],
      (logs) => {
        if (!logs) {
          logger.warning(
            'CurveStableExt: Log collecting failed. Pools refetching',
          )
          return this.addMarketsFromFactory()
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
          `CurveStableExt: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
        )
      },
    )
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('CurveStableExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    try {
      const { eventName, args } = decodeEventLog({
        abi: [...curveStablePoolNGEvents, ...curveStablePoolNGFactoryEvents],
        data: log.data,
        topics: log.topics,
      })

      if (log.removed) {
        this.addMarketByPoolAddress(log.address)
        return 'eventRemoved'
      }

      switch (eventName) {
        case 'TokenExchange':
        case 'TokenExchangeUnderlying':
          return this.handleTokenExchange(log, args)

        case 'AddLiquidity':
          return this.handleAddLiquidity(log, args)

        case 'RemoveLiquidity':
          return this.handleRemoveLiquidity(log, args)

        case 'RemoveLiquidityOne':
          return this.handleRemoveLiquidityOne(log, args)

        case 'RemoveLiquidityImbalance':
          return this.handleRemoveLiquidityImbalance(log, args)

        case 'RampA':
          return this.handleRampA(log, args)

        case 'StopRampA':
          return this.handleStopRampA(log, args)

        case 'ApplyNewFee':
          return this.handleApplyNewFee(log, args)
        case 'PlainPoolDeployed':
          return this.handlePlainPoolDeployed(log, args)
        default:
          logger.warning(`CurveStableExt: Unknown event ${eventName}`)
          return 'eventUnknown'
      }
    } catch (error) {
      logger.warning('CurveStableExt: Failed to decode log', { error, log })
      return 'eventUnknown'
    }
  }

  private handleTokenExchange(
    log: Log,
    args:
      | EventTypes<typeof CURVE_STABLE_POOL_NG_ABI>['TokenExchange']['args']
      | EventTypes<
          typeof CURVE_STABLE_POOL_NG_ABI
        >['TokenExchangeUnderlying']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    pool.core.updateReserve(
      Number(args.sold_id),
      pool.core.reserves[Number(args.sold_id)] + args.tokens_sold,
    )
    pool.core.updateReserve(
      Number(args.bought_id),
      pool.core.reserves[Number(args.bought_id)] - args.tokens_bought,
    )

    return 'eventKnown'
  }

  private handleAddLiquidity(
    log: Log,
    args: EventTypes<typeof CURVE_STABLE_POOL_NG_ABI>['AddLiquidity']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    invariant(args.token_amounts.length === pool.core.reserves.length)

    const tokenAmounts = args.token_amounts
    for (let i = 0; i < pool.core.reserves.length; i++) {
      pool.core.updateReserve(i, pool.core.reserves[i] + tokenAmounts[i])
    }

    return 'eventKnown'
  }

  private handleRemoveLiquidity(
    log: Log,
    args: EventTypes<
      typeof CURVE_STABLE_POOL_NG_ABI
    >['RemoveLiquidity']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    invariant(args.token_amounts.length === pool.core.reserves.length)
    const tokenAmounts = args.token_amounts
    for (let i = 0; i < pool.core.reserves.length; i++) {
      pool.core.updateReserve(i, pool.core.reserves[i] - tokenAmounts[i])
    }

    return 'eventKnown'
  }

  private handleRemoveLiquidityOne(
    log: Log,
    args: EventTypes<
      typeof CURVE_STABLE_POOL_NG_ABI
    >['RemoveLiquidityOne']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    const coinIndex = Number(args.token_id)
    const coinAmount = args.coin_amount
    pool.core.updateReserve(
      coinIndex,
      pool.core.reserves[coinIndex] - coinAmount,
    )

    return 'eventKnown'
  }

  private handleRemoveLiquidityImbalance(
    log: Log,
    args: EventTypes<
      typeof CURVE_STABLE_POOL_NG_ABI
    >['RemoveLiquidityImbalance']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    invariant(args.token_amounts.length === pool.core.reserves.length)
    const tokenAmounts = args.token_amounts
    for (let i = 0; i < pool.core.reserves.length; i++) {
      pool.core.updateReserve(i, pool.core.reserves[i] - tokenAmounts[i])
    }

    return 'eventKnown'
  }

  private handleRampA(
    log: Log,
    args: EventTypes<typeof CURVE_STABLE_POOL_NG_ABI>['RampA']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    const newA = args.new_A
    const futureTime = args.future_time
    pool.core.rampA(newA, futureTime)

    return 'eventKnown'
  }

  private handleStopRampA(
    log: Log,
    _args: EventTypes<typeof CURVE_STABLE_POOL_NG_ABI>['StopRampA']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    pool.core.stopRampA()

    return 'eventKnown'
  }

  private handleApplyNewFee(
    log: Log,
    args: EventTypes<typeof CURVE_STABLE_POOL_NG_ABI>['ApplyNewFee']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    pool.core.setFee(args.fee)
    pool.core.setOffpegFeeMultiplier(args.offpeg_fee_multiplier)

    return 'eventKnown'
  }

  private handlePlainPoolDeployed(
    log: Log,
    args: EventTypes<
      typeof CURVE_STABLE_POOL_NG_FACTORY_ABI
    >['PlainPoolDeployed']['args'],
  ): EventType {
    if (isAddressEqual(log.address, this.factory.stablePoolFactory)) {
      logger.warning(
        `CurveStableExt: PlainPoolDeployed event on non-factory address ${log.address}`,
      )
      return 'eventIgnore'
    }

    this.addMarketByPoolAddress(args.pool)

    return 'eventKnown'
  }

  private startPollingDynamicRates() {
    loopInterval(async () => {
      if (!this.started) return
      await this.pollDynamicRates()
    }, this.factory.ratesPollingInterval)
  }

  private async pollDynamicRates() {
    const poolsWithDynamicRates = Array.from(this.pools.entries()).filter(
      ([, state]) =>
        state.status === PoolStatus.ValidPool &&
        state.core.poolAssetTypes.some(
          (type) =>
            type === CurveAssetType.Oracle || type === CurveAssetType.ERC4626,
        ),
    )

    if (poolsWithDynamicRates.length === 0) return

    const { blockNumber, results } = await multicallWithBlock(this.client, {
      allowFailure: true,
      contracts: poolsWithDynamicRates.map(([poolAddress]) => {
        return {
          address: poolAddress,
          abi: CURVE_STABLE_POOL_NG_ABI,
          functionName: 'stored_rates',
        } as const
      }),
    })

    for (const [
      index,
      [poolAddress, poolState],
    ] of poolsWithDynamicRates.entries()) {
      const result = results[index]

      // If the call failed, mark pool as IgnorePool
      if (result.status === 'failure') {
        logger.error(
          `CurveStableExt: Failed to fetch rates for pool ${poolAddress}, marking as IgnorePool`,
          result.error,
        )
        poolState.status = PoolStatus.IgnorePool
        continue
      }

      const newRates = result.result
      const currentRates = poolState.core.rateMultipliers
      let hasChanged = false

      for (let i = 0; i < newRates.length; i++) {
        if (currentRates[i] !== newRates[i]) {
          hasChanged = true
          break
        }
      }

      if (
        hasChanged &&
        blockNumber.result &&
        blockNumber.result > poolState.latestSnapshotBlock
      ) {
        poolState.core.setRateMultipliers([...newRates])
        poolState.latestSnapshotBlock = Number(blockNumber.result)
      }
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const [err] = await this.addMarketsFromFactory()
    if (err) {
      throw err
    }

    this.started = true

    if (this.factory.ratesPollingInterval) {
      this.startPollingDynamicRates()
    }

    if (this.factory.balancePollingInterval) {
      this.startPollingRebasingBalances()
    }

    logger.info(
      `CurveStableExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.pools.size} pools`,
    )
  }

  private async addMarketsFromFactory(): SafePromise<void> {
    try {
      const poolCount = await this.client.readContract({
        abi: CURVE_STABLE_POOL_NG_FACTORY_ABI,
        address: this.factory.stablePoolFactory,
        functionName: 'pool_count',
      })

      logger.info(`CurveStableExt: Found ${poolCount} pools in factory`)

      if (poolCount === 0n) {
        return safeResult(undefined)
      }

      const { blockNumber, results } = await multicallWithBlock(this.client, {
        allowFailure: true,
        contracts: [
          {
            abi: OBReaderAbi,
            address: this.OBReader,
            functionName: 'getCurveStableNGPools',
            args: [
              this.factory.stablePoolFactory,
              0n, // skip
              poolCount, // limit
            ],
          },
        ],
      })

      if (blockNumber.error) {
        return safeError(blockNumber.error)
      }

      if (results[0].error) {
        return safeError(results[0].error)
      }

      for (const pool of results[0].result) {
        if (isSupportedPool(pool)) {
          const poolAddress = pool.pool

          if (this.pools.has(poolAddress)) {
            logger.info(
              `CurveStableExt: Pool ${poolAddress} already exists, skipping`,
            )
            continue
          }

          const tokens = await Promise.all(
            pool.coins.map((t) => this.tokenManager.findToken(t)),
          )
          if (tokens.some((t) => t === undefined)) {
            logger.error(
              `CurveStableExt: Invalid tokens in pool ${poolAddress}`,
            )
            continue
          }

          const core = new CurveStablePoolCore({
            poolAddress,
            tokens: tokens.map((t) => t!.toRToken),
            fee: pool.fee,
            reserves: [...pool.balances],
            rateMultipliers: tokens.map((t) => 10n ** BigInt(36 - t!.decimals)),
            offpegFeeMultiplier: pool.offPegFeeMultiplier,
            initialA: pool.initialA,
            futureA: pool.futureA,
            initialATime: pool.initialATime,
            futureATime: pool.futureATime,
            poolAssetTypes: pool.poolAssetTypes.map(
              (type) => type as CurveAssetType,
            ),
            swapGasCostBuy: this.factory.buyGasCost,
            swapGasCostSell: this.factory.sellGasCost,
          })

          this.pools.set(poolAddress, {
            status: PoolStatus.ValidPool,
            latestSnapshotBlock: Number(blockNumber.result),
            core,
            containsRebasingTokens: pool.poolAssetTypes.some(
              (type) => type === CurveAssetType.Rebasing,
            ),
          })
        }
      }
    } catch (error) {
      logger.error('CurveStableExt: Error in addMarketsFromFactory', { error })
      return safeError(
        error instanceof Error ? error : new Error(String(error)),
      )
    }

    return safeResult(undefined)
  }

  private async addMarketByPoolAddress(addresses: Address): SafePromise<void> {
    const { blockNumber, results } = await multicallWithBlock(this.client, {
      allowFailure: true,
      contracts: [
        {
          abi: OBReaderAbi,
          address: this.OBReader,
          functionName: 'getCurveStableNGPoolByAddress',
          args: [addresses, this.factory.stablePoolFactory],
        },
      ],
    })

    if (blockNumber.error) {
      return safeError(blockNumber.error)
    }

    if (results[0].error) {
      logger.error(
        'CurveStableExt: Failed to fetch pool data',
        results[0].error,
      )
      return safeError(results[0].error)
    }

    const poolData = results[0].result

    if (!isSupportedPool(poolData)) {
      logger.info(
        `CurveStableExt: Pool ${addresses} is not supported, skipping`,
      )
      return safeResult(undefined)
    }

    const tokens = await Promise.all(
      poolData.coins.map((t) => this.tokenManager.findToken(t)),
    )
    if (tokens.some((t) => t === undefined)) {
      logger.error(`CurveStableExt: Invalid tokens in pool ${poolData.pool}`)
      return safeResult(undefined)
    }

    const core = new CurveStablePoolCore({
      poolAddress: poolData.pool,
      tokens: tokens.map((t) => t!.toRToken),
      fee: poolData.fee,
      reserves: [...poolData.balances],
      rateMultipliers: tokens.map((t) => 10n ** BigInt(36 - t!.decimals)),
      offpegFeeMultiplier: poolData.offPegFeeMultiplier,
      initialA: poolData.initialA,
      futureA: poolData.futureA,
      initialATime: poolData.initialATime,
      futureATime: poolData.futureATime,
      poolAssetTypes: poolData.poolAssetTypes.map(
        (type) => type as CurveAssetType,
      ),
      swapGasCostBuy: this.factory.buyGasCost,
      swapGasCostSell: this.factory.sellGasCost,
    })

    this.pools.set(poolData.pool, {
      status: PoolStatus.ValidPool,
      latestSnapshotBlock: Number(blockNumber.result),
      core,
      containsRebasingTokens: poolData.poolAssetTypes.some(
        (type) => type === CurveAssetType.Rebasing,
      ),
    })

    return safeResult(undefined)
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: CurveStablePoolCode[]
    fetching: Promise<CurveStablePoolCode>[]
  } {
    const prefetched: CurveStablePoolCode[] = []

    for (const { core } of this.pools.values()) {
      if (
        core.tokens.some((t) => containsToken(tokens0, t)) &&
        core.tokens.some((t) => containsToken(tokens1, t))
      ) {
        prefetched.push(
          ...core
            .createRPool()
            .map(
              (rPool) =>
                new CurveStablePoolCode(rPool, this.factory.liquidityProvider),
            ),
        )
      }
    }

    return {
      prefetched,
      fetching: [],
    }
  }

  getCurrentPoolCodes(): CurveStablePoolCode[] {
    const poolCodes: CurveStablePoolCode[] = []
    for (const poolState of this.pools.values()) {
      if (poolState.status !== PoolStatus.ValidPool) continue

      const rPools = poolState.core.createRPool()

      for (const rPool of rPools) {
        poolCodes.push(
          new CurveStablePoolCode(rPool, this.factory.liquidityProvider),
        )
      }
    }

    return poolCodes
  }

  getCurrentPoolsState() {
    return this.pools.values()
  }

  isStarted(): boolean {
    return this.started
  }

  private startPollingRebasingBalances() {
    loopInterval(async () => {
      if (!this.started) return
      await this.pollRebasingBalances()
    }, this.factory.balancePollingInterval)
  }

  private async pollRebasingBalances() {
    const rebasingPools = Array.from(
      this.pools.values().filter((state) => state.containsRebasingTokens),
    )

    if (rebasingPools.length === 0) return

    const contracts: Array<{
      address: Address
      abi: typeof erc20Abi
      functionName: 'balanceOf'
      args: [Address]
    }> = []
    const poolTokensMapping: Map<
      number,
      {
        tokenIndex: number
        poolAddress: Address
      }
    > = new Map()

    for (const poolState of rebasingPools) {
      for (const [tokenIndex, token] of poolState.core.tokens.entries()) {
        if (
          poolState.core.poolAssetTypes[tokenIndex] === CurveAssetType.Rebasing
        ) {
          contracts.push({
            address: token.address,
            abi: erc20Abi,
            functionName: 'balanceOf',
            args: [poolState.core.poolAddress],
          })
          poolTokensMapping.set(contracts.length - 1, {
            tokenIndex,
            poolAddress: poolState.core.poolAddress,
          })
        }
      }
    }

    const [err, results] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts,
      }),
    )

    if (err) {
      logger.error('CurveStableExt: Failed to fetch rebasing balances', err)
      return
    }
    for (const [index, balance] of results.results.entries()) {
      const { poolAddress, tokenIndex } = poolTokensMapping.get(index)!
      const poolState = this.pools.get(poolAddress)

      if (!poolState) return

      const currentBalance = poolState.core.reserves[tokenIndex]!

      if (
        currentBalance !== balance &&
        results.blockNumber > poolState.latestSnapshotBlock
      ) {
        poolState.core.updateReserve(tokenIndex, balance)
        poolState.latestSnapshotBlock = Number(results.blockNumber)
        logger.debug(
          `CurveStableExt: Updated balance for pool ${poolAddress} token ${tokenIndex}: ${currentBalance} -> ${balance}`,
        )
      }
    }
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.pools.size, {
      stablePoolFactory: this.factory.stablePoolFactory,
      OBReader: this.OBReader,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByTokenCount = Array.from(this.pools.values()).reduce<
      Record<string, number>
    >((acc, pool) => {
      const tokenCount = pool.core.tokens.length
      const key = `${tokenCount}-token-pools`
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.pools.size,
      poolsByTokenCount,
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
