import {
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  BalancerV2ComposableStablePoolCode,
  type BalancerV2SupportedChainIds,
  type ChainLiquidityProviders,
  routeGasEstimates,
} from '@oogabooga/graph'
import {
  type BalV2PoolCore,
  ComposableStablePoolCore,
  type ComposableStablePoolCoreConstructorParams,
  ComposableStableRPool,
} from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  decodeEventLog,
  type Hex,
  type Log,
  type PublicClient,
  toHex,
} from 'viem'
import type { EventType } from '../'
import type { LogFilter2 } from '../LogFilter2'
import type { TokenManager } from '../TokenManager'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { COMPOSABLE_STABLE_POOL_ABI } from './abi/BalancerV2ComposableStablePool.abi'
import { ComposableStablePoolAbi } from './abi/BalancerV2Event.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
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
  private readonly PACKED_AMPLIFICATION_DATA_SLOT = 9
  private readonly _AMP_START_VALUE_OFFSET = 0
  private readonly _AMP_END_VALUE_OFFSET = 64
  private readonly _AMP_START_TIME_OFFSET = 128
  private readonly _AMP_END_TIME_OFFSET = 192
  private readonly _AMP_VALUE_BIT_LENGTH = 64
  private readonly _AMP_TIMESTAMP_BIT_LENGTH = 64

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
      'BalancerV2(ComposableStable)',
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

  private decodeUint(word: Hex, offset: number, bitLength: number) {
    const value = BigInt(word)

    const mask = (1n << BigInt(bitLength)) - 1n

    return (value >> BigInt(offset)) & mask
  }
  private getAmplificationData(amplificationData: Hex) {
    return {
      startValue: this.decodeUint(
        amplificationData,
        this._AMP_START_VALUE_OFFSET,
        this._AMP_VALUE_BIT_LENGTH,
      ),
      endValue: this.decodeUint(
        amplificationData,
        this._AMP_END_VALUE_OFFSET,
        this._AMP_VALUE_BIT_LENGTH,
      ),
      startTime: this.decodeUint(
        amplificationData,
        this._AMP_START_TIME_OFFSET,
        this._AMP_TIMESTAMP_BIT_LENGTH,
      ),
      endTime: this.decodeUint(
        amplificationData,
        this._AMP_END_TIME_OFFSET,
        this._AMP_TIMESTAMP_BIT_LENGTH,
      ),
    }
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
    // biome-ignore lint/suspicious/noExplicitAny: TODO: fix this
    handler(poolTracker, args as any, Number(log.blockNumber))
    return 'eventKnown'
  }

  handleAmpUpdateStarted(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<ComposableStableAddingFields>,
    args: EventTypes<
      typeof ComposableStablePoolAbi
    >['AmpUpdateStarted']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.startAmpTime = args.startTime
      poolTracker.endAmpTime = args.endTime
      poolTracker.startAmpValue = args.startValue
      poolTracker.endAmpValue = args.endValue
      poolTracker.ampValueLastBlockSnapshot = blockNumber

      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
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
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.endAmpValue = args.currentValue
      poolTracker.ampValueLastBlockSnapshot = blockNumber

      return
    }
    if (blockNumber <= poolTracker.latestSnapshotBlock) {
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
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (Array.isArray(poolTracker.tokenRateCache)) {
        poolTracker.tokenRateCache.push({
          rate: args.rate,
          index: Number(args.tokenIndex),
          lastBlock: blockNumber,
        })
      } else {
        poolTracker.tokenRateCache = [
          {
            rate: args.rate,
            index: Number(args.tokenIndex),
            lastBlock: blockNumber,
          },
        ]
      }

      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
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

    const [resultsErr, resultsResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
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
            abi: COMPOSABLE_STABLE_POOL_ABI,
            functionName: 'getAmplificationParameter',
          },
        ],
      }),
    )

    if (resultsErr) {
      return safeError(resultsErr)
    }

    const { blockNumber, results: resultsData } = resultsResponse
    const [
      [tokens, [...balances]],
      swapFeePercentage,
      [
        amplificationParameterValue,
        amplificationParameterChange,
        amplificationParameterPrecision,
      ],
    ] = resultsData

    // Pool not found
    if (!amplificationParameterValue || !amplificationParameterPrecision) {
      logger.info(`${this.logPrefix}: Pool not found-${poolId}`)
      return safeResult(undefined)
    }

    let startAmplificationChangeTime = 0n
    let startAmplificationValue = 0n
    let endAmplificationChangeTime = 0n
    let endAmplificationValue = amplificationParameterValue

    if (amplificationParameterChange) {
      // we need to fetch the prerequisite data for the amp value calculation
      const [amplificationPackedDataErr, amplificationPackedDataData] =
        await safeReliableTry(() =>
          this.client.getStorageAt({
            address: poolAddress,
            slot: toHex(this.PACKED_AMPLIFICATION_DATA_SLOT),
          }),
        )

      if (amplificationPackedDataErr)
        return safeError(amplificationPackedDataErr)

      const { startTime, endTime, endValue, startValue } =
        this.getAmplificationData(amplificationPackedDataData as Hex)

      startAmplificationChangeTime = startTime
      startAmplificationValue = startValue
      endAmplificationChangeTime = endTime
      endAmplificationValue = endValue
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

    const [tokenRatesCacheErr, tokenRatesCacheResponse] = await safeReliableTry(
      () =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: knownTokens.map(
            ({ address }) =>
              ({
                address: poolAddress,
                abi: COMPOSABLE_STABLE_POOL_ABI,
                functionName: 'getTokenRate',
                args: [address],
              }) as const,
          ),
        }),
    )

    if (tokenRatesCacheErr) return safeError(tokenRatesCacheErr)

    const { results: tokenRatesCacheData } = tokenRatesCacheResponse
    const tokenRatesCache: bigint[] = []

    for (const [index, tokenRateCache] of tokenRatesCacheData.entries()) {
      if (tokenRateCache === undefined)
        return safeError(
          new Error(`Token Rate cache not found for ${knownTokens[index]}`),
        )

      tokenRatesCache.push(tokenRateCache)
    }

    return safeResult({
      vault: factory.vault,
      tokens: knownTokens,
      poolId,
      fee: swapFeePercentage,
      reserves: balances,
      ampPrecision: amplificationParameterPrecision,
      startAmplificationChangeTime,
      startAmplificationValue,
      endAmplificationChangeTime,
      endAmplificationValue,
      blockNumber: Number(blockNumber),
      tokenRatesCache,
    })
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>,
  ): BalancerV2ComposableStablePoolCode[] {
    const pools: BalancerV2ComposableStablePoolCode[] = []
    const composableCore = core as ComposableStablePoolCore

    if (!composableCore.invariantCache) return []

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
    data: ComposableStablePoolCoreConstructorParams & { blockNumber: number },
  ):
    | (ComposableStablePoolCoreConstructorParams & { blockNumber: number })
    | undefined {
    const patchedData = super.patchOnChainData(addingPoolTracker, data)

    if (patchedData === undefined) {
      return patchedData
    }

    if (Array.isArray(addingPoolTracker.tokenRateCache)) {
      addingPoolTracker.tokenRateCache.forEach((r) => {
        if (r !== undefined && r.lastBlock > patchedData.blockNumber) {
          patchedData.tokenRatesCache[r.index] = r.rate
        }
      })
    }

    return patchedData
  }
}
