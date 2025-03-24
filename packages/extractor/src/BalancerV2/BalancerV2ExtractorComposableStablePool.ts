import {
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  BalancerV2ComposableStablePoolCode,
  type LiquidityProviders,
  isPromiseFulfilled,
  isPromiseRejected,
  routeGasEstimates,
} from '@oogabooga/graph'
import {
  type BalV2PoolCore,
  ComposableStablePoolCore,
  type ComposableStablePoolCoreConstructorParams,
  ComposableStableRPool,
} from '@oogabooga/graph/tines'
import type { EventType } from 'src'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { TokenManager } from 'src/TokenManager'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  type Log,
  type PublicClient,
  decodeEventLog,
} from 'viem'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { COMPOSABLE_STABLE_POOL_ABI } from './abi/BalancerV2ComposableStablePool.abi'
import { ComposableStablePoolAbi } from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import {
  type ComposableStableAddingFields,
  type EventHandlerMap,
  type EventTypes,
  type FactoryBalancerV2,
  PoolStatus,
  SupportedPoolTypes,
  type ValidOrUpdatingOrAddingPoolTracker,
} from './types'

export class BalancerV2ExtractorComposableStablePool extends BalancerV2ExtractorPoolBase<
  typeof ComposableStablePoolAbi,
  ComposableStablePoolCoreConstructorParams,
  ComposableStableRPool,
  ComposableStableAddingFields
> {
  protected _specificHandlers: EventHandlerMap<
    typeof ComposableStablePoolAbi,
    ComposableStableAddingFields
  >
  protected poolType = SupportedPoolTypes.ComposableStable
  constructor(
    client: PublicClient,
    factories: FactoryBalancerV2[],
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    super(
      client,
      factories,
      cacheDir,
      logFilter,
      'BalancerV2(ComposableStable)',
      multiCallAggregator,
      tokenManager,
    )

    this._specificHandlers = {
      SwapFeePercentageChanged: this.handleSwapFeePercentageChanges.bind(this),
      AmpUpdateStarted: this.handleAmpUpdateStarted.bind(this),
      AmpUpdateStopped: this.handleAmpUpdateStopped.bind(this),
      TokenRateCacheUpdated: this.handleTokenRateCacheUpdated.bind(this),
    }

    this.logFilter.addFilter(ComposableStablePoolAbi, (logs) => {
      if (!logs) {
        logger.warning(
          `${this.logPrefix}: Log collecting failed. Pools refetching`,
        )
        return
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>

      for (const log of logs) {
        const eventType = this.processSpecificLog(log)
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

  processSpecificLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: ComposableStablePoolAbi,
      data: log.data,
      topics: log.topics,
    })

    if (log.blockNumber === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })

      return 'eventUnknown'
    }

    const poolTracker = this.poolMap.get(toLowerCaseAddress(log.address))

    if (!poolTracker || poolTracker.status === PoolStatus.NoPool) {
      return 'eventIgnore'
    }

    if (poolTracker && log.removed) {
      this.fetchLatestPool(poolTracker)
      return 'eventRemoved'
    }

    if (poolTracker.status === PoolStatus.IgnorePool) {
      return 'eventIgnore'
    }

    const handler = this._specificHandlers[eventName]

    if (!handler) {
      return 'eventUnknown'
    }

    handler(poolTracker, args as any)
    return 'eventKnown'
  }

  handleAmpUpdateStarted(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<ComposableStableAddingFields>,
    args: EventTypes<
      typeof ComposableStablePoolAbi
    >['AmpUpdateStarted']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.startAmpTime = args.startTime
      poolTracker.endAmpTime = args.endTime
      poolTracker.startAmpValue = args.startValue
      poolTracker.endAmpValue = args.endValue

      return
    }

    invariant(poolTracker.core instanceof ComposableStablePoolCore)

    poolTracker.core.setAmplificationParameterChange(
      args.startValue,
      args.endValue,
      args.startTime,
      args.endTime,
    )
  }

  handleAmpUpdateStopped(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<ComposableStableAddingFields>,
    args: EventTypes<
      typeof ComposableStablePoolAbi
    >['AmpUpdateStopped']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.endAmpValue = args.currentValue
      return
    }
    invariant(poolTracker.core instanceof ComposableStablePoolCore)

    poolTracker.core.handleAmplificationValueStopped(args.currentValue)
  }

  handleTokenRateCacheUpdated(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<ComposableStableAddingFields>,
    args: EventTypes<
      typeof ComposableStablePoolAbi
    >['TokenRateCacheUpdated']['args'],
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (Array.isArray(poolTracker.tokenRateCache)) {
        poolTracker.tokenRateCache[Number(args.tokenIndex)] = args.rate
      } else {
        poolTracker.tokenRateCache = []
        poolTracker.tokenRateCache[Number(args.tokenIndex)] = args.rate
      }

      return
    }
    invariant(poolTracker.core instanceof ComposableStablePoolCore)

    poolTracker.core.handleTokenRateCacheChanged(
      Number(args.tokenIndex),
      args.rate,
    )
  }

  protected async queryOnChainData(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): SafePromise<
    | (ComposableStablePoolCoreConstructorParams & { blockNumber: number })
    | undefined
  > {
    const [poolIdErr, poolIdData] = await safeReliableTry(() =>
      this.multiCallAggregator.call(
        poolAddress,
        BALANCERV2_BASE_POOL_ABI,
        'getPoolId',
      ),
    )

    if (poolIdErr) {
      return safeError(poolIdErr)
    }

    const poolId = poolIdData.returnValue as Hex

    const results = await Promise.allSettled([
      safeReliableTry(() =>
        this.multiCallAggregator.call(
          factory.vault,
          BALANCERV2_VAULT_ABI,
          'getPoolTokens',
          [poolId],
        ),
      ),
      safeReliableTry(() =>
        this.multiCallAggregator.call(
          poolAddress,
          BALANCERV2_BASE_POOL_ABI,
          'getSwapFeePercentage',
        ),
      ),
      safeReliableTry(() =>
        this.multiCallAggregator.call(
          poolAddress,
          COMPOSABLE_STABLE_POOL_ABI,
          'getAmplificationParameter',
        ),
      ),
    ])

    if (results.some(isPromiseRejected)) {
      results.forEach((result) => {
        if (isPromiseRejected(result)) {
          logger.error(
            `${this.logPrefix}: Data fetch has failed:  ${result.reason}`,
          )
        }
      })

      return safeResult(undefined)
    }

    const [
      [poolTokensErr, poolTokensData],
      [swapFeePercentageErr, swapFeePercentageData],
      [amplificationParameterErr, amplificationParameterData],
    ] = results.filter(isPromiseFulfilled).map(({ value }) => value)

    if (poolTokensErr) return safeError(poolTokensErr)
    if (swapFeePercentageErr) return safeError(swapFeePercentageErr)
    if (amplificationParameterErr) return safeError(amplificationParameterErr)

    const [tokens, balances, lastChangeBlock] = poolTokensData.returnValue as [
      Address[],
      bigint[],
      bigint,
    ]
    const swapFeePercentage = swapFeePercentageData.returnValue as bigint
    const [amplificationParameterValue, , amplificationParameterPrecision] =
      amplificationParameterData.returnValue as [bigint, boolean, bigint]

    // Pool not found
    if (!amplificationParameterValue || !amplificationParameterPrecision) {
      logger.info(`${this.logPrefix}: Pool not found-${poolIdData}`)
      return safeResult(undefined)
    }

    invariant(
      tokens.length === balances.length,
      `${this.logPrefix}: Balances length does not match tokens length`,
    )

    const knownTokens = (
      await Promise.all(tokens.map((t) => this.tokenManager.findToken(t)))
    )
      .map((t) => t?.toRToken)
      .filter((kt) => !!kt)

    if (knownTokens.length !== tokens.length) {
      logger.warning(`${this.logPrefix}: Pool could not find all tokens`)
      return safeResult(undefined)
    }

    const ratesResults = await Promise.all(
      knownTokens.map(({ address }) =>
        safeReliableTry(() =>
          this.multiCallAggregator.call(
            poolAddress,
            COMPOSABLE_STABLE_POOL_ABI,
            'getTokenRate',
            [address],
          ),
        ),
      ),
    )

    const tokenRatesCache = []

    for (const [tokenRateCacheErr, tokenRateCacheData] of ratesResults) {
      if (tokenRateCacheErr) return safeError(tokenRateCacheErr)

      tokenRatesCache.push(tokenRateCacheData.returnValue as bigint)
    }

    return safeResult({
      vault: factory.vault,
      tokens: knownTokens,
      poolId: poolIdData.returnValue as Hex,
      fee: swapFeePercentage,
      reserves: balances,
      ampPrecision: amplificationParameterPrecision,
      startAmplificationChangeTime: 0n,
      startAmplificationValue: 0n,
      endAmplificationChangeTime: 0n,
      endAmplificationValue: amplificationParameterValue,
      blockNumber: Number(lastChangeBlock),
      tokenRatesCache,
    })
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    provider: LiquidityProviders,
  ): BalancerV2ComposableStablePoolCode[] {
    const pools: BalancerV2ComposableStablePoolCode[] = []
    const composableCore = core as ComposableStablePoolCore

    const bptTokenIndex = composableCore.getBptIdx()
    for (let i = 0; i < core.tokens.length; ++i) {
      if (i === bptTokenIndex) continue
      for (let j = i + 1; j < core.tokens.length; ++j) {
        if (j === bptTokenIndex) continue
        pools.push(
          new BalancerV2ComposableStablePoolCode(
            new ComposableStableRPool(
              composableCore,
              i,
              j,
              routeGasEstimates.BALANCER_V2_STABLE_BUY,
              routeGasEstimates.BALANCER_V2_STABLE_SELL,
            ),
            provider,
          ),
        )
      }
    }

    return pools
  }
  protected createPoolCore(
    params: ComposableStablePoolCoreConstructorParams,
  ): BalV2PoolCore {
    return new ComposableStablePoolCore(params)
  }

  protected override patchOnChainData(
    addingPoolTracker: Extract<
      ValidOrUpdatingOrAddingPoolTracker<ComposableStableAddingFields>,
      { status: PoolStatus.AddingPool }
    >,
    data: ComposableStablePoolCoreConstructorParams,
  ): ComposableStablePoolCoreConstructorParams | undefined {
    const patchedData = super.patchOnChainData(addingPoolTracker, data)

    if (patchedData === undefined) {
      return patchedData
    }

    if (Array.isArray(addingPoolTracker.tokenRateCache)) {
      addingPoolTracker.tokenRateCache.forEach((r, i) => {
        if (r !== undefined) {
          patchedData.tokenRatesCache[i] = r
        }
      })
    }

    return patchedData
  }
}
