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

  protected async queryOnChainData(
    pools: Array<{ poolAddress: Address; factory: FactoryBalancerV2 }>,
  ): SafePromise<
    AddressMap<
      | (ComposableStablePoolCoreConstructorParams & { blockNumber: number })
      | undefined
    >
  > {
    if (pools.length === 0) {
      return safeResult(new Map())
    }

    this.takeMemorySnapshot(`batch-query-start-${pools.length}-pools`)

    const allTokensSet = new Set<Address>()
    const poolsWithBasicData: Array<{
      poolAddress: Address
      factory: FactoryBalancerV2
      poolId: `0x${string}`
      tokens: readonly Address[]
      balances: readonly bigint[]
      fee: bigint
      ampParams: readonly [bigint, boolean, bigint]
    }> = []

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

    const allValidPools = pools.map(({ poolAddress, factory }, index) => ({
      poolAddress,
      factory,
      poolId: poolIdsResults[index],
      index,
    }))

    if (allValidPools.length === 0) {
      return safeResult(new Map())
    }

    const [basicDataErr, basicDataResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        blockNumber,
        contracts: allValidPools.flatMap(({ poolAddress, factory, poolId }) => [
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
            abi: COMPOSABLE_STABLE_POOL_ABI,
            functionName: 'getAmplificationParameter' as const,
          },
        ]),
      }),
    )

    if (basicDataErr) {
      return safeError(basicDataErr)
    }

    const { results: basicDataResults } = basicDataResponse

    allValidPools.forEach((pool, poolIndex) => {
      const baseIndex = poolIndex * 3
      const poolTokensResult = basicDataResults[baseIndex] as readonly [
        readonly Address[],
        readonly bigint[],
        bigint,
      ]
      const fee = basicDataResults[baseIndex + 1] as bigint
      const ampParams = basicDataResults[baseIndex + 2] as readonly [
        bigint,
        boolean,
        bigint,
      ]

      if (!poolTokensResult || !ampParams) return

      const [tokens, balances] = poolTokensResult
      for (const t of tokens) {
        allTokensSet.add(t)
      }

      poolsWithBasicData.push({
        poolAddress: pool.poolAddress,
        factory: pool.factory,
        poolId: pool.poolId,
        tokens,
        balances,
        fee,
        ampParams,
      })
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

    const ampChangeContracts: Array<{
      address: Address
      poolAddress: Address
    }> = []
    for (const pool of poolsWithBasicData) {
      if (pool.ampParams[1]) {
        // amplificationParameterChange
        ampChangeContracts.push({
          address: pool.poolAddress,
          poolAddress: pool.poolAddress,
        })
      }
    }

    const ampChangeData = new Map<Address, `0x${string}`>()
    if (ampChangeContracts.length > 0) {
      const [ampErr, ampResponse] = await safeReliableTry(() =>
        Promise.all(
          ampChangeContracts.map(({ address }) =>
            this.client.getStorageAt({
              address,
              slot: toHex(this.PACKED_AMPLIFICATION_DATA_SLOT),
            }),
          ),
        ),
      )

      if (!ampErr) {
        ampChangeContracts.forEach((contract, i) => {
          const data = ampResponse[i]
          if (data) {
            ampChangeData.set(contract.poolAddress, data)
          }
        })
      }
    }

    const tokenRateContracts: Array<{
      poolAddress: Address
      tokenAddress: Address
      poolIndex: number
      tokenIndex: number
    }> = []

    poolsWithBasicData.forEach((pool, poolIndex) => {
      const knownTokens = pool.tokens
        .map((t) => tokenMap.get(t))
        .filter((t) => !!t)
      if (knownTokens.length === pool.tokens.length) {
        knownTokens.forEach((token, tokenIndex) => {
          tokenRateContracts.push({
            poolAddress: pool.poolAddress,
            tokenAddress: token.address,
            poolIndex,
            tokenIndex,
          })
        })
      }
    })

    const [tokenRateErr, tokenRateResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: 100,
        blockNumber,
        contracts: tokenRateContracts.map(({ poolAddress, tokenAddress }) => ({
          address: poolAddress,
          abi: COMPOSABLE_STABLE_POOL_ABI,
          functionName: 'getTokenRate' as const,
          args: [tokenAddress],
        })),
      }),
    )

    const tokenRateMap = new AddressMap<bigint[]>()
    if (!tokenRateErr) {
      tokenRateContracts.forEach((contract, i) => {
        const { poolAddress, tokenIndex } = contract
        if (!tokenRateMap.has(poolAddress)) {
          tokenRateMap.set(poolAddress, [])
        }
        const rates = tokenRateMap.get(poolAddress)!
        rates[tokenIndex] = tokenRateResponse.results[i]
      })
    }

    const resultMap = new AddressMap<
      | (ComposableStablePoolCoreConstructorParams & { blockNumber: number })
      | undefined
    >()

    for (const pool of poolsWithBasicData) {
      const knownTokens = pool.tokens
        .map((t) => tokenMap.get(t))
        .filter((t) => !!t)

      if (knownTokens.length !== pool.tokens.length) {
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      const [ampValue, ampChange, ampPrecision] = pool.ampParams
      if (!ampValue || !ampPrecision) {
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      let startAmplificationChangeTime = 0n
      let startAmplificationValue = 0n
      let endAmplificationChangeTime = 0n
      let endAmplificationValue = ampValue

      if (ampChange && ampChangeData.has(pool.poolAddress)) {
        const ampData = this.getAmplificationData(
          ampChangeData.get(pool.poolAddress) as Hex,
        )
        startAmplificationChangeTime = ampData.startTime
        startAmplificationValue = ampData.startValue
        endAmplificationChangeTime = ampData.endTime
        endAmplificationValue = ampData.endValue
      }

      const tokenRatesCache = [...(tokenRateMap.get(pool.poolAddress) || [])]
      if (tokenRatesCache.length !== knownTokens.length) {
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      resultMap.set(pool.poolAddress, {
        vault: pool.factory.vault,
        tokens: knownTokens,
        poolId: pool.poolId,
        fee: pool.fee,
        reserves: [...pool.balances],
        ampPrecision,
        startAmplificationChangeTime,
        startAmplificationValue,
        endAmplificationChangeTime,
        endAmplificationValue,
        blockNumber: Number(blockNumber),
        tokenRatesCache,
      })
    }

    this.takeMemorySnapshot(`batch-query-end-${pools.length}-pools`)

    return safeResult(resultMap)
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
