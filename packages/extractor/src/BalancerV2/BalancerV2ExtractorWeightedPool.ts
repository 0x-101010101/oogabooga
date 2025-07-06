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
  type ChainLiquidityProviders,
  routeGasEstimates,
} from '@oogabooga/graph'
import {
  type BalV2PoolCore,
  WeightedPoolCore,
  type WeightedPoolCoreConstructorParams,
  WeightedRPool,
} from '@oogabooga/graph/tines'
import type { EventType } from 'src'
import type { LogFilter2 } from 'src/LogFilter2'
import type { TokenManager } from 'src/TokenManager'
import { type Address, decodeEventLog, type Log, type PublicClient } from 'viem'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { WeightedPoolAbi } from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import { WEIGHTED_POOL_ABI } from './abi/BalancerV2WeigthedPool.abi'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
import {
  type BalancerV2SupportedChainIds,
  type EventHandlerMap,
  type FactoryBalancerV2,
  PoolStatus,
  SupportedPoolTypes,
  type WeightedAddingFields,
} from './types'

export class BalancerV2ExtractorWeightedPool extends BalancerV2ExtractorPoolBase<
  typeof WeightedPoolAbi,
  WeightedPoolCoreConstructorParams,
  WeightedRPool,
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
    tokenManager: TokenManager,
  ) {
    super(
      client,
      factories,
      cacheDir,
      logFilter,
      'BalancerV2(Weighted)',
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
    (WeightedPoolCoreConstructorParams & { blockNumber: number }) | undefined
  > {
    const [poolIdErr, poolId] = await safeReliableTry(() =>
      this.client.readContract({
        address: poolAddress,
        abi: BALANCERV2_BASE_POOL_ABI,
        functionName: 'getPoolId',
      }),
    )

    if (poolIdErr) {
      return safeError(poolIdErr)
    }

    const [resultsErr, results] = await safeReliableTry(() =>
      this.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: factory.vault,
            abi: BALANCERV2_VAULT_ABI,
            functionName: 'getPoolTokens',
            args: [poolId],
          },
          {
            address: poolAddress,
            abi: BALANCERV2_BASE_POOL_ABI,
            functionName: 'getSwapFeePercentage',
          },
          {
            address: poolAddress,
            abi: WEIGHTED_POOL_ABI,
            functionName: 'getNormalizedWeights',
          },
        ],
      }),
    )

    if (resultsErr) return safeError(resultsErr)

    const [[tokens, [...reserves], lastChangeBlock], fee, [...weights]] =
      results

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
      poolId,
      fee,
      reserves,
      blockNumber: Number(lastChangeBlock),
      weights,
    })
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    _provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>,
  ): BalancerV2WeightedPoolCode[] {
    const pools: BalancerV2WeightedPoolCode[] = []

    for (let i = 0; i < core.tokens.length; ++i)
      for (let j = i + 1; j < core.tokens.length; ++j)
        pools.push(
          new BalancerV2WeightedPoolCode(
            new WeightedRPool(
              core as WeightedPoolCore,
              i,
              j,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
            ),
          ),
        )

    return pools
  }
  protected createPoolCore(
    params: WeightedPoolCoreConstructorParams,
  ): BalV2PoolCore {
    return new WeightedPoolCore(params)
  }
}
