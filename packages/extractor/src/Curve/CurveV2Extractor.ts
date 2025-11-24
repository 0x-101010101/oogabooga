import {
  AddressMap,
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  type ChainLiquidityProviders,
  CurveV2PoolCode,
  type CurveV2SupportedChainIds,
  containsToken,
  type Token,
} from '@oogabooga/graph'
import { CurveV2RPool } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { OBReaderAbi } from '../OBReader.abi'
import { CURVE_V2_POOL_FACTORY_ABI } from './abis/CurveV2Factory.abi'
import { curveV2Events, curveV2FactoryEvents } from './CurveV2Events'
import type { EventTypes } from './types'

export type FactoryCurveV2 = {
  twoCryptoPoolFactory: Address
  liquidityProvider: ChainLiquidityProviders<CurveV2SupportedChainIds>
  buyGasCost: number
  sellGasCost: number
}

export type CurveV2PoolState = {
  latestSnapshotBlock: number
  rPool: CurveV2RPool
}

export type CurveV2PoolInfo = {
  pool: Address
  coins: readonly [Address, Address]
  balances: readonly [bigint, bigint]
  A: bigint
  gamma: bigint
  midFee: bigint
  outFee: bigint
  feeGamma: bigint
  priceScale: bigint
  precisions: readonly [bigint, bigint]
  D: bigint
}

export class CurveV2Extractor {
  readonly client: PublicClient
  readonly factory: FactoryCurveV2
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  // Key is the pool address
  pools = new AddressMap<CurveV2PoolState>()
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('CurveV2')

  constructor(
    client: PublicClient,
    factory: FactoryCurveV2,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
    readonly OBReader: Address,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter([...curveV2Events, ...curveV2FactoryEvents], (logs) => {
      if (!logs) {
        logger.warning('CurveV2Ext: Log collecting failed. Pools refetching')
        return this.addOrUpdateMarketsFromFactory()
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
        `CurveV2Ext: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('CurveV2Ext: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    try {
      const { eventName, args } = decodeEventLog({
        abi: [...curveV2Events, ...curveV2FactoryEvents],
        data: log.data,
        topics: log.topics,
      })

      if (log.removed) {
        this.addMarketByPoolAddress(log.address)
        return 'eventRemoved'
      }

      switch (eventName) {
        case 'TokenExchange':
          return this.handleTokenExchange(log, args)

        case 'AddLiquidity':
          return this.handleAddLiquidity(log, args)

        case 'RemoveLiquidity':
          return this.handleRemoveLiquidity(log, args)

        case 'RemoveLiquidityOne':
          return this.handleRemoveLiquidityOne(log, args)

        case 'NewParameters':
          return this.handleNewParameters(log, args)

        case 'RampAgamma':
          return this.handleRampAgamma(log, args)

        case 'StopRampA':
          return this.handleStopRampA(log, args)

        case 'ClaimAdminFee':
          return this.handleClaimAdminFee(log, args)

        case 'TwocryptoPoolDeployed':
          return this.handleTwocryptoPoolDeployed(log, args)

        default:
          logger.warning(`CurveV2Ext: Unknown event ${eventName}`)
          return 'eventUnknown'
      }
    } catch (error) {
      logger.warning('CurveV2Ext: Failed to decode log', { error, log })
      return 'eventUnknown'
    }
  }

  private handleTokenExchange(
    log: Log,
    args: EventTypes<typeof curveV2Events>['TokenExchange']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Update reserves based on the swap
    // For token exchange:
    // - sold_id gains tokens_sold
    // - bought_id loses tokens_bought (already includes fee deduction)
    const newReserve0 =
      args.sold_id === 0n
        ? pool.rPool.reserve0 + args.tokens_sold
        : pool.rPool.reserve0 - args.tokens_bought

    const newReserve1 =
      args.sold_id === 1n
        ? pool.rPool.reserve1 + args.tokens_sold
        : pool.rPool.reserve1 - args.tokens_bought

    pool.rPool.updateReserves(newReserve0, newReserve1)

    // Update price scale from the event
    pool.rPool.updatePriceScale(args.packed_price_scale)

    return 'eventKnown'
  }

  // Simplified event handlers - uncomment and implement when proper imports are available
  private handleAddLiquidity(
    log: Log,
    args: EventTypes<typeof curveV2Events>['AddLiquidity']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Add liquidity increases both reserves by the token_amounts
    const newReserve0 = pool.rPool.reserve0 + args.token_amounts[0]
    const newReserve1 = pool.rPool.reserve1 + args.token_amounts[1]

    pool.rPool.updateReserves(newReserve0, newReserve1)

    // Update price scale from the event (this is the final price_scale after tweak_price)
    // The updatePriceScale method will also recalculate D with the new reserves and price_scale
    pool.rPool.updatePriceScale(args.packed_price_scale)

    return 'eventKnown'
  }

  private handleRemoveLiquidity(
    log: Log,
    args: EventTypes<typeof curveV2Events>['RemoveLiquidity']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Remove liquidity decreases both reserves by the token_amounts
    const newReserve0 = pool.rPool.reserve0 - args.token_amounts[0]
    const newReserve1 = pool.rPool.reserve1 - args.token_amounts[1]

    pool.rPool.updateReserves(newReserve0, newReserve1)

    // For balanced withdrawals, D is reduced proportionally and price_scale doesn't change
    // We need to recalculate D based on the new reserves
    pool.rPool.recalculateD()

    return 'eventKnown'
  }

  private handleRemoveLiquidityOne(
    log: Log,
    args: EventTypes<typeof curveV2Events>['RemoveLiquidityOne']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Remove liquidity one decreases the specific token reserve
    // coin_index specifies which token was withdrawn
    if (args.coin_index === 0n) {
      const newReserve0 = pool.rPool.reserve0 - args.coin_amount
      pool.rPool.updateReserves(newReserve0, pool.rPool.reserve1)
    } else {
      const newReserve1 = pool.rPool.reserve1 - args.coin_amount
      pool.rPool.updateReserves(pool.rPool.reserve0, newReserve1)
    }

    // Update price scale from the event (this is the final price_scale after tweak_price)
    // The updatePriceScale method will also recalculate D with the new reserves and price_scale
    pool.rPool.updatePriceScale(args.packed_price_scale)

    return 'eventKnown'
  }

  private handleNewParameters(
    log: Log,
    args: EventTypes<typeof curveV2Events>['NewParameters']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Update fee parameters using the setFeeParameters method
    pool.rPool.setFeeParameters(args.mid_fee, args.out_fee, args.fee_gamma)
    return 'eventKnown'
  }

  private handleRampAgamma(
    log: Log,
    args: EventTypes<typeof curveV2Events>['RampAgamma']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // RampAgamma event provides unpacked values: initial_A, future_A, initial_gamma, future_gamma, initial_time, future_time
    pool.rPool.setRampAgamma(
      args.initial_A,
      args.future_A,
      args.initial_gamma,
      args.future_gamma,
      args.initial_time,
      args.future_time,
    )
    return 'eventKnown'
  }

  private handleStopRampA(
    log: Log,
    args: EventTypes<typeof curveV2Events>['StopRampA']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // StopRampA event provides unpacked values: current_A, current_gamma, time
    pool.rPool.setStopRampA(args.current_A, args.current_gamma, args.time)
    return 'eventKnown'
  }

  private handleClaimAdminFee(
    log: Log,
    args: EventTypes<typeof curveV2Events>['ClaimAdminFee']['args'],
  ): EventType {
    const pool = this.pools.get(log.address)

    if (!pool) {
      this.addMarketByPoolAddress(log.address)
      return 'eventKnown'
    }

    if (Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    // Admin fee claims reduce pool balances by the claimed token amounts
    // args.tokens contains the amounts of each token claimed as admin fees
    const newReserve0 = pool.rPool.reserve0 - args.tokens[0]
    const newReserve1 = pool.rPool.reserve1 - args.tokens[1]

    pool.rPool.updateReserves(newReserve0, newReserve1)

    // Admin fee claim reduces D proportionally but doesn't change price_scale
    // We need to recalculate D based on the new reserves
    pool.rPool.recalculateD()

    return 'eventKnown'
  }

  private handleTwocryptoPoolDeployed(
    log: Log,
    args: EventTypes<
      typeof curveV2FactoryEvents
    >['TwocryptoPoolDeployed']['args'],
  ): EventType {
    if (!isAddressEqual(log.address, this.factory.twoCryptoPoolFactory)) {
      logger.warning(
        `CurveV2Ext: TwocryptoPoolDeployed event on non-factory address ${log.address}`,
      )
      return 'eventIgnore'
    }

    this.addMarketByPoolAddress(args.pool)
    return 'eventKnown'
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const [err] = await this.addOrUpdateMarketsFromFactory()
    if (err) {
      throw err
    }

    this.started = true

    logger.info(
      `CurveV2Ext is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.pools.size} pools`,
    )
  }

  private async addOrUpdateMarketsFromFactory(): SafePromise<void> {
    try {
      const poolCount = await this.client.readContract({
        abi: CURVE_V2_POOL_FACTORY_ABI,
        address: this.factory.twoCryptoPoolFactory,
        functionName: 'pool_count',
      })

      logger.info(`CurveV2Ext: Found ${poolCount} pools in factory`)

      if (poolCount === 0n) {
        return safeResult(undefined)
      }

      // Use multicallWithBlock to get pool data with block number
      const { blockNumber, results } = await multicallWithBlock(this.client, {
        allowFailure: true,
        contracts: [
          {
            abi: OBReaderAbi,
            address: this.OBReader,
            functionName: 'getCurveV2Pools',
            args: [this.factory.twoCryptoPoolFactory, 0n, poolCount],
          },
        ],
      })

      if (blockNumber.error) {
        return safeError(blockNumber.error)
      }

      if (results[0].error) {
        return safeError(results[0].error)
      }

      // Process each pool with its data
      for (const poolInfo of results[0].result) {
        await this.processPoolInfo(poolInfo, Number(blockNumber.result))
      }
    } catch (error) {
      logger.error('CurveV2Ext: Error in addMarketsFromFactory', error)
      return safeError(
        error instanceof Error ? error : new Error(String(error)),
      )
    }

    return safeResult(undefined)
  }

  private async addMarketByPoolAddress(
    poolAddress: Address,
  ): SafePromise<void> {
    try {
      // Use multicallWithBlock to get pool data with block number
      const { blockNumber, results } = await multicallWithBlock(this.client, {
        allowFailure: true,
        contracts: [
          {
            abi: OBReaderAbi,
            address: this.OBReader,
            functionName: 'getCurveV2PoolByAddress',
            args: [poolAddress],
          },
        ],
      })

      if (blockNumber.error) {
        return safeError(blockNumber.error)
      }

      if (results[0].error) {
        logger.error('CurveV2Ext: Failed to fetch pool data', results[0].error)
        return safeError(results[0].error)
      }

      const poolData = results[0].result

      await this.processPoolInfo(poolData, Number(blockNumber.result))
    } catch (error) {
      logger.error('CurveV2Ext: Error in addMarketByPoolAddress', error, {
        poolAddress,
      })
      return safeError(
        error instanceof Error ? error : new Error(String(error)),
      )
    }

    return safeResult(undefined)
  }

  private async processPoolInfo(
    poolInfo: CurveV2PoolInfo,
    blockNumber: number,
  ): SafePromise<void> {
    try {
      const {
        pool: poolAddress,
        coins,
        balances: _balances,
        A: _A,
        gamma: _gamma,
        midFee: _midFee,
        outFee: _outFee,
        feeGamma: _feeGamma,
        priceScale: _priceScale,
        precisions: _precisions,
        D: _D,
      } = poolInfo

      if (this.pools.has(poolAddress)) {
        logger.info(`CurveV2Ext: Pool ${poolAddress} already exists, skipping`)
        return safeResult(undefined)
      }

      const tokens = await Promise.all([
        this.tokenManager.findToken(coins[0]),
        this.tokenManager.findToken(coins[1]),
      ])

      const isTokenPairValid = (
        tokens: [Token | undefined, Token | undefined],
      ): tokens is [Token, Token] => {
        return tokens.every((t) => t !== undefined)
      }

      if (!isTokenPairValid(tokens)) {
        logger.error(`CurveV2Ext: Invalid tokens in pool ${poolAddress}`)
        return safeResult(undefined)
      }

      const rPool = new CurveV2RPool(
        poolAddress,
        tokens[0].toRToken,
        tokens[1].toRToken,
        _balances[0],
        _balances[1],
        _D,
        _priceScale,
        _midFee,
        _outFee,
        _feeGamma,
        (_A << 128n) | _gamma, // Pack A and gamma as initialAGamma
        (_A << 128n) | _gamma, // Pack A and gamma as futureAGamma (same as initial when not ramping)
        BigInt(Math.floor(Date.now() / 1000)), // initialAGammaTime (current timestamp)
        BigInt(Math.floor(Date.now() / 1000)), // futureAGammaTime (same as initial when not ramping)
        this.factory.buyGasCost,
        this.factory.sellGasCost,
      )

      this.pools.set(poolAddress, {
        latestSnapshotBlock: blockNumber,
        rPool,
      })

      logger.info(`CurveV2Ext: Added pool ${poolAddress}`)
    } catch (error) {
      logger.error('CurveV2Ext: Error in processPoolInfo', error, {
        poolInfo,
      })
      return safeError(
        error instanceof Error ? error : new Error(String(error)),
      )
    }

    return safeResult(undefined)
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: CurveV2PoolCode[]
    fetching: Promise<CurveV2PoolCode>[]
  } {
    const prefetched: CurveV2PoolCode[] = []

    for (const { rPool } of this.pools.values()) {
      const poolTokens = [rPool.token0, rPool.token1]
      if (
        poolTokens.some((t) => containsToken(tokens0, t)) &&
        poolTokens.some((t) => containsToken(tokens1, t))
      ) {
        prefetched.push(
          new CurveV2PoolCode(rPool, this.factory.liquidityProvider),
        )
      }
    }

    return {
      prefetched,
      fetching: [],
    }
  }

  getCurrentPoolCodes(): CurveV2PoolCode[] {
    const poolCodes: CurveV2PoolCode[] = []
    for (const { rPool } of this.pools.values()) {
      poolCodes.push(new CurveV2PoolCode(rPool, this.factory.liquidityProvider))
    }
    return poolCodes
  }

  getCurrentPoolsState() {
    return this.pools.values()
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.pools.size, {})
  }

  getDetailedMemoryAnalysis() {
    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.pools.size,
      { active: this.pools.size },
      {},
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
