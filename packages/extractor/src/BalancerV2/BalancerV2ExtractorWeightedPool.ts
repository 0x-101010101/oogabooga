import {
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  BalancerV2WeightedPoolCode,
  type LiquidityProviders,
  isPromiseFulfilled,
  isPromiseRejected,
  routeGasEstimates,
} from '@oogabooga/graph'
import {
  type BalV2PoolCore,
  BalV2WeightedPoolCore,
  type BalV2WeightedPoolCoreConstructorParams,
  BalV2WeightedRPool,
} from '@oogabooga/graph/tines'
import type { EventType } from 'src'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { TokenManager } from 'src/TokenManager'
import {
  type Address,
  type Hex,
  type Log,
  type PublicClient,
  decodeEventLog,
} from 'viem'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { WeightedPoolAbi } from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import { WEIGHTED_POOL_ABI } from './abi/BalancerV2WeigthedPool.abi'
import {
  type EventHandlerMap,
  type FactoryBalancerV2,
  PoolStatus,
  SupportedPoolTypes,
  type WeightedAddingFields,
} from './types'

export class BalancerV2ExtractorWeightedPool extends BalancerV2ExtractorPoolBase<
  typeof WeightedPoolAbi,
  BalV2WeightedPoolCoreConstructorParams,
  BalV2WeightedRPool,
  WeightedAddingFields
> {
  protected _specificHandlers: EventHandlerMap<
    typeof WeightedPoolAbi,
    WeightedAddingFields
  >
  protected poolType = SupportedPoolTypes.Weighted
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
      'BalancerV2(Weighted)',
      multiCallAggregator,
      tokenManager,
    )

    this._specificHandlers = {
      SwapFeePercentageChanged: this.handleSwapFeePercentageChanges.bind(this),
    }

    this.logFilter.addFilter(WeightedPoolAbi, (logs) => {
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
        const eventType = this.processSpecificLog(log) // todo this might be a problem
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
        `${this.logPrefix}:: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  processSpecificLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: WeightedPoolAbi,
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

  protected async queryOnChainData(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): SafePromise<
    | (BalV2WeightedPoolCoreConstructorParams & { blockNumber: number })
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
          WEIGHTED_POOL_ABI,
          'getNormalizedWeights',
        ),
      ),
    ])

    if (results.some(isPromiseRejected)) {
      results.forEach((result) => {
        if (isPromiseRejected(result)) {
          logger.error(
            `${this.logPrefix}: Weighted data fetch has failed:  ${result.reason}`,
          )
        }
      })

      return safeResult(undefined)
    }

    const [
      [poolTokensErr, poolTokensData],
      [swapFeePercentageErr, swapFeePercentageData],
      [normalizedWeightsErr, normalizedWeightsData],
    ] = results.filter(isPromiseFulfilled).map(({ value }) => value)

    if (poolTokensErr) return safeError(poolTokensErr)
    if (swapFeePercentageErr) return safeError(swapFeePercentageErr)
    if (normalizedWeightsErr) return safeError(normalizedWeightsErr)

    const [tokens, balances, lastChangeBlock] = poolTokensData.returnValue as [
      Address[],
      bigint[],
      bigint,
    ]
    const swapFeePercentage = swapFeePercentageData.returnValue as bigint
    const normalizedWeights = normalizedWeightsData.returnValue as bigint[]

    // Pool not found
    if (!normalizedWeights) {
      logger.info(`${this.logPrefix}:: Pool not found-${poolIdData}`)
      return safeResult(undefined)
    }

    const knownTokens = (
      await Promise.all(tokens.map((t) => this.tokenManager.findToken(t)))
    )
      .map((t) => t?.toRToken)
      .filter((kt) => !!kt)

    if (knownTokens.length !== tokens.length) {
      logger.warning(
        `${this.logPrefix}: Weighted pool could not find all tokens`,
      )
      return safeResult(undefined)
    }

    return safeResult({
      vault: factory.vault,
      tokens: knownTokens,
      poolId: poolIdData.returnValue as Hex,
      fee: swapFeePercentage,
      reserves: balances,
      blockNumber: Number(lastChangeBlock),
      weights: normalizedWeights,
    })
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    provider: LiquidityProviders,
  ): BalancerV2WeightedPoolCode[] {
    const pools: BalancerV2WeightedPoolCode[] = []

    for (let i = 0; i < core.tokens.length; ++i)
      for (let j = i + 1; j < core.tokens.length; ++j)
        pools.push(
          new BalancerV2WeightedPoolCode(
            new BalV2WeightedRPool(
              core as BalV2WeightedPoolCore,
              i,
              j,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
            ),
            provider,
          ),
        )

    return pools
  }
  protected createPoolCore(
    params: BalV2WeightedPoolCoreConstructorParams,
  ): BalV2PoolCore {
    return new BalV2WeightedPoolCore(params)
  }
}
