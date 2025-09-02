import {
  AddressMap,
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  type BalancerV2SupportedChainIds,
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
import { type Address, decodeEventLog, type Log, type PublicClient } from 'viem'
import type { EventType } from '../'
import type { LogFilter2 } from '../LogFilter2'
import type { TokenManager } from '../TokenManager'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { WeightedPoolAbi } from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import { WEIGHTED_POOL_ABI } from './abi/BalancerV2WeigthedPool.abi'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
import {
  type EventHandlerMap,
  type FactoryBalancerV2,
  PoolStatus,
  SupportedPoolTypes,
} from './types'

export class BalancerV2ExtractorWeightedPool extends BalancerV2ExtractorPoolBase<
  typeof WeightedPoolAbi,
  WeightedPoolCoreConstructorParams,
  WeightedRPool
> {
  protected _specificHandlers: EventHandlerMap<typeof WeightedPoolAbi>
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
      abi: WeightedPoolAbi,
      data: log.data,
      topics: log.topics,
    })

    if (log.blockNumber === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })

      return 'eventUnknown'
    }

    const poolTracker = this.poolMap.get(log.address)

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

    handler(poolTracker, args, Number(log.blockNumber))
    return 'eventKnown'
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>,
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
            provider,
          ),
        )

    return pools
  }
  protected createPoolCore(
    params: WeightedPoolCoreConstructorParams,
  ): BalV2PoolCore {
    return new WeightedPoolCore(params)
  }

  protected async queryOnChainData(
    pools: Array<{ poolAddress: Address; factory: FactoryBalancerV2 }>,
  ): SafePromise<
    AddressMap<
      (WeightedPoolCoreConstructorParams & { blockNumber: number }) | undefined
    >
  > {
    if (pools.length === 0) {
      return safeResult(new Map())
    }

    const resultMap = new AddressMap<
      (WeightedPoolCoreConstructorParams & { blockNumber: number }) | undefined
    >()

    const allTokensSet = new Set<Address>()

    const [poolIdErr, poolIdsResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        contracts: pools.map(({ poolAddress }) => ({
          address: poolAddress,
          abi: BALANCERV2_BASE_POOL_ABI,
          functionName: 'getPoolId' as const,
        })),
      }),
    )

    if (poolIdErr) {
      return safeError(poolIdErr)
    }

    const blockNumber = poolIdsResponse.blockNumber
    const { results: poolIdsResults } = poolIdsResponse

    const poolsWithIds = pools.map(({ poolAddress, factory }, index) => {
      return {
        poolAddress,
        factory,
        poolId: poolIdsResults[index],
        index,
      }
    })

    if (poolsWithIds.length === 0) {
      return safeResult(new Map())
    }

    const [basicDataErr, basicDataResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        blockNumber,
        contracts: poolsWithIds.flatMap(({ poolAddress, factory, poolId }) => [
          {
            address: factory.vault,
            abi: BALANCERV2_VAULT_ABI,
            functionName: 'getPoolTokens' as const,
            args: [poolId],
          },
          {
            address: poolAddress,
            abi: BALANCERV2_BASE_POOL_ABI,
            functionName: 'getSwapFeePercentage' as const,
          },
          {
            address: poolAddress,
            abi: WEIGHTED_POOL_ABI,
            functionName: 'getNormalizedWeights' as const,
          },
        ]),
      }),
    )

    if (basicDataErr) {
      return safeError(basicDataErr)
    }

    const { results: basicDataResults } = basicDataResponse

    const poolsData = poolsWithIds.map((pool, poolIndex) => {
      const baseIndex = poolIndex * 3
      const poolTokensResult = basicDataResults[baseIndex] as readonly [
        readonly Address[],
        readonly bigint[],
        bigint,
      ]
      const fee = basicDataResults[baseIndex + 1] as bigint
      const weights = basicDataResults[baseIndex + 2] as readonly bigint[]

      const [tokens, reserves] = poolTokensResult
      for (const t of tokens) {
        allTokensSet.add(t)
      }
      return {
        poolAddress: pool.poolAddress,
        factory: pool.factory,
        poolId: pool.poolId,
        tokens,
        reserves,
        fee,
        weights,
      }
    })

    const uniqueTokens = Array.from(allTokensSet)
    const tokenResults = await Promise.all(
      uniqueTokens.map((t) => this.tokenManager.findToken(t)),
    )

    const tokenMap = new AddressMap<
      NonNullable<(typeof tokenResults)[0]>['toRToken']
    >()
    uniqueTokens.forEach((addr, i) => {
      const token = tokenResults[i]
      if (token?.toRToken) {
        tokenMap.set(addr, token.toRToken)
      }
    })

    for (const pool of poolsData) {
      const knownTokens = pool.tokens
        .map((t) => tokenMap.get(t))
        .filter((t) => !!t)

      if (knownTokens.length !== pool.tokens.length) {
        logger.warning(
          `${this.logPrefix}: Weighted pool could not find all tokens`,
        )
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      resultMap.set(pool.poolAddress, {
        vault: pool.factory.vault,
        tokens: knownTokens,
        poolId: pool.poolId,
        fee: pool.fee,
        reserves: [...pool.reserves],
        blockNumber: Number(blockNumber),
        weights: [...pool.weights],
      })
    }

    return safeResult(resultMap)
  }
}
