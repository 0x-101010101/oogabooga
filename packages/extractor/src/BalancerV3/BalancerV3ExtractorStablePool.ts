import {
  AddressMap,
  loopInterval,
  multicallWithBlock,
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import {
  BalancerV3StablePoolCode,
  type ChainLiquidityProviders,
  routeGasEstimates,
  type Token,
} from '@oogabooga/graph'
import {
  type BalV3StablePoolConstructorParams,
  BalV3StablePoolCore,
  BalV3StableRPool,
  type RToken,
} from '@oogabooga/graph/tines'
import {
  type Address,
  decodeAbiParameters,
  decodeEventLog,
  fromHex,
  getAbiItem,
  isAddressEqual,
  type Log,
  type PublicClient,
  zeroAddress,
} from 'viem'
import type { EventType } from '../'
import type { LogFilter2 } from '../LogFilter2'
import { MemoryProfiler } from '../MemoryProfiler'
import { PermanentCache } from '../PermanentCache'
import type { TokenManager } from '../TokenManager'
import { RATE_PROVIDER_ABI } from './abi/BalancerRateProvider.abi'
import { vaultEvents } from './abi/BalancerV3Events'
import { BALANCERV3_STABLE_POOL_ABI } from './abi/BalancerV3StablePool.abi'
import { BALANCERV3_SURGE_HOOK_ABI } from './abi/BalancerV3SurgeHook.abi'
import type { BALANCERV3_VAULT_ABI } from './abi/BalancerV3Vault.abi'
import { BALANCERV3_VAULT_EXENSION_ABI } from './abi/BalancerV3VaultExtension.abi'
import {
  type BalancerV3Pool,
  BalancerV3SubgraphPoolType,
  type BalancerV3SupportedChainIds,
  balancerV3PoolsResponseSchema,
  type EventHandlerMap,
  type EventTypes,
  type FactoryBalancerV3,
  getChainFilterForSubgraph,
  type PoolCoreMetadata,
  PoolStatus,
  type PoolTracker,
  type StableAddingFields,
  SupportedPoolTypes,
  type ValidOrUpdatingOrAddingPoolTracker,
  type ValidPoolTracker,
} from './types'

function readyForRouting(
  poolTracker?: PoolTracker,
): poolTracker is ValidPoolTracker {
  return (
    poolTracker?.status === PoolStatus.ValidPool ||
    poolTracker?.status === PoolStatus.UpdatingPool
  )
}

export class BalancerV3ExtractorStablePool {
  private readonly factories: FactoryBalancerV3[]
  private readonly factoryMap: AddressMap<FactoryBalancerV3> =
    new AddressMap<FactoryBalancerV3>()
  private readonly poolPermanentCache: PermanentCache<PoolCoreMetadata>
  private readonly memoryProfiler = new MemoryProfiler(
    'BalancerV3ExtractorStablePool',
  )
  private started = false
  protected readonly logPrefix: string
  protected readonly logFilter: LogFilter2
  protected readonly tokenManager: TokenManager
  protected readonly client: PublicClient
  protected poolType = SupportedPoolTypes.Stable

  protected _vaultHandlers: EventHandlerMap<typeof BALANCERV3_VAULT_ABI>

  public readonly poolMap: AddressMap<PoolTracker> =
    new AddressMap<PoolTracker>()

  constructor(
    client: PublicClient,
    factories: FactoryBalancerV3[],
    cacheDir: string,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.logPrefix = 'BalancerV3(Stable)'
    this.factories = factories
    this.client = client
    this.poolPermanentCache = new PermanentCache(
      cacheDir,
      `${this.logPrefix}-${this.client.chain?.id}`,
    )
    this.tokenManager = tokenManager
    this.logFilter = logFilter

    for (const factory of factories) {
      this.factoryMap.set(factory.vault, factory)
    }

    this._vaultHandlers = {
      Swap: this.handleSwap.bind(this),
      LiquidityAdded: this.handleLiquidityAdded.bind(this),
      LiquidityRemoved: this.handleLiquidityRemoved.bind(this),
      SwapFeePercentageChanged: this.handleSwapFeePercentageChanged.bind(this),
      VaultAuxiliary: this.handleVaultAuxiliary.bind(this),
      PoolPausedStateChanged: this.handlePoolPausedStateChanged.bind(this),
    }

    this.logFilter.addFilter(vaultEvents, (logs) => {
      if (!logs) {
        logger.warning(
          `${this.logPrefix}: Log collecting failed. Pools refetching`,
        )
        this.fetchLatestPools()
        return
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
        `${this.logPrefix}: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })

    this.startPollingRates()
  }

  isStarted() {
    return this.started
  }

  startPollingRates() {
    for (const factory of this.factories) {
      loopInterval(async () => {
        if (!this.started) return
        await this.pollTokenRates(factory)
      }, factory.ratesPollingInterval)
    }
  }

  private async pollTokenRates(factory: FactoryBalancerV3) {
    const eligiblePools = this.poolMap
      .values()
      .filter(readyForRouting)
      .filter((p) => isAddressEqual(p.factory.vault, factory.vault))

    const rateProviderAddresses = _.unique(
      eligiblePools
        .flatMap((p) => p.core.tokenRatesProviders)
        .filter((addr) => !isAddressEqual(addr, zeroAddress))
        .toArray(),
    )

    const [err, rates] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: rateProviderAddresses.map((address) => {
          return {
            address,
            abi: RATE_PROVIDER_ABI,
            functionName: 'getRate',
          } as const
        }),
      }),
    )

    if (err) {
      logger.error(`${this.logPrefix}: Failed to fetch token rates`, err)
      return
    }

    const ratesMap = rateProviderAddresses.reduce<AddressMap<bigint>>(
      (map, address, index) => {
        const rate = rates.results[index]
        if (rate !== undefined) {
          map.set(address, rate)
        }
        return map
      },
      new AddressMap<bigint>(),
    )

    for (const pool of eligiblePools) {
      if (
        pool.status !== PoolStatus.ValidPool &&
        pool.status !== PoolStatus.UpdatingPool
      )
        continue

      const updatedRates = [...pool.core.tokenRates]
      let changed = false
      for (const [index, address] of pool.core.tokenRatesProviders.entries()) {
        const rate = ratesMap.get(address)
        if (rate !== undefined && updatedRates[index] !== rate) {
          updatedRates[index] = rate
          changed = true
        }
      }
      if (changed) {
        pool.core.updateTokenRates(updatedRates)
      }
    }
  }

  private async fetchPoolType(
    factory: FactoryBalancerV3,
    poolAddress: Address,
  ): SafePromise<SupportedPoolTypes | undefined> {
    const query = `
      query PoolGetPools($where: GqlPoolFilter) {
        poolGetPools(where: $where) {
          id
          poolTokens {
            address
          }
          type
          address
        }
      }
    `
    const variables = {
      where: {
        chainIn: getChainFilterForSubgraph(
          this.client.chain?.id as BalancerV3SupportedChainIds,
        ),
        idIn: toLowerCaseAddress(poolAddress),
      },
    }

    const request = new Request(factory.subgraphUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    })

    const [err, res] = await reliableFetchJson(
      balancerV3PoolsResponseSchema,
      request,
    )

    if (err) {
      logger.error(
        `${this.logPrefix}: Failed to fetch pool type for ${poolAddress}`,
        err,
      )
      return safeError(err)
    }

    const pool = res.data.poolGetPools.find((p) =>
      isAddressEqual(p.address, poolAddress),
    )

    if (!pool) {
      logger.warning(`${this.logPrefix}: Pool ${poolAddress} not found in API`)
      return safeResult(undefined)
    }

    if (pool.type === BalancerV3SubgraphPoolType.STABLE) {
      return safeResult(SupportedPoolTypes.Stable)
    }

    logger.debug(
      `${this.logPrefix}: Pool type ${pool.type} is not supported (pool: ${poolAddress})`,
    )
    return safeResult(undefined)
  }

  processLog(log: Log): EventType {
    try {
      const { args, eventName } = decodeEventLog({
        abi: vaultEvents,
        data: log.data,
        topics: log.topics,
      })

      if (log.blockNumber === null) {
        logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })
        return 'eventUnknown'
      }

      const factory = this.factoryMap.get(log.address)

      if (!factory || !isAddressEqual(factory.vault, log.address)) {
        logger.debug(`${this.logPrefix}: Event from non-Vault address`, {
          eventAddress: log.address,
        })
        return 'eventIgnore'
      }

      const poolTracker = this.poolMap.get(args.pool)

      if (!poolTracker || poolTracker.status === PoolStatus.NoPool) {
        this.addPoolByLog(args.pool, factory, Number(log.blockNumber))
        return 'eventIgnore'
      }

      if (poolTracker.status === PoolStatus.IgnorePool) {
        return 'eventIgnore'
      }

      if (poolTracker && log.removed) {
        this.fetchLatestPool(poolTracker)
        return 'eventRemoved'
      }

      const handler = this._vaultHandlers[eventName]

      if (!handler) {
        return 'eventUnknown'
      }
      // biome-ignore lint/suspicious/noExplicitAny: TODO: fix this
      handler(poolTracker, args as any, Number(log.blockNumber))
      return 'eventKnown'
    } catch (error) {
      logger.debug(`${this.logPrefix}: Error processing log`, error)
      return 'eventUnknown'
    }
  }

  private handleSwap(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BALANCERV3_VAULT_ABI>['Swap']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (!Array.isArray(poolTracker.swapEntries)) {
        poolTracker.swapEntries = []
      }
      poolTracker.swapEntries.push({
        tokenIn: args.tokenIn,
        tokenOut: args.tokenOut,
        amountIn: args.amountIn,
        amountOut: args.amountOut,
        blockNumber,
      })
      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    const { tokens } = poolTracker.core

    const tokenInIndex = tokens.findIndex((t) =>
      isAddressEqual(t.address, args.tokenIn),
    )
    const tokenOutIndex = tokens.findIndex((t) =>
      isAddressEqual(t.address, args.tokenOut),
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

    poolTracker.core.applyReserveDelta(indexes, deltas)
  }

  private handleLiquidityAdded(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BALANCERV3_VAULT_ABI>['LiquidityAdded']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (!Array.isArray(poolTracker.liquidityEntries)) {
        poolTracker.liquidityEntries = []
      }
      poolTracker.liquidityEntries.push({
        deltas: [...args.amountsAddedRaw],
        blockNumber,
      })
      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    const { tokens } = poolTracker.core
    const amountsAddedRaw = [...args.amountsAddedRaw]

    const indexes: number[] = []
    const deltas: bigint[] = []
    for (let i = 0; i < tokens.length && i < amountsAddedRaw.length; i++) {
      indexes.push(i)
      deltas.push(amountsAddedRaw[i])
    }

    poolTracker.core.applyReserveDelta(indexes, deltas)
  }

  private handleLiquidityRemoved(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BALANCERV3_VAULT_ABI>['LiquidityRemoved']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      if (!poolTracker.liquidityEntries) {
        poolTracker.liquidityEntries = []
      }
      poolTracker.liquidityEntries.push({
        deltas: [...args.amountsRemovedRaw],
        blockNumber,
      })
      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    const { tokens } = poolTracker.core
    const amountsRemovedRaw = [...args.amountsRemovedRaw]

    const indexes: number[] = []
    const deltas: bigint[] = []
    for (let i = 0; i < tokens.length && i < amountsRemovedRaw.length; i++) {
      indexes.push(i)
      deltas.push(-amountsRemovedRaw[i])
    }

    poolTracker.core.applyReserveDelta(indexes, deltas)
  }

  private handleSwapFeePercentageChanged(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<
      typeof BALANCERV3_VAULT_ABI
    >['SwapFeePercentageChanged']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.feeEntry = {
        fee: args.swapFeePercentage,
        blockNumber,
      }
      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    poolTracker.core.updateFee(args.swapFeePercentage)
  }

  private handleVaultAuxiliary(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<typeof BALANCERV3_VAULT_ABI>['VaultAuxiliary']['args'],
    blockNumber: number,
  ) {
    const poolAddress = args.pool
    const eventKey = args.eventKey
    const eventData = args.eventData

    let eventKeyString: string
    try {
      eventKeyString = fromHex(eventKey, 'string')
    } catch (error) {
      logger.debug(
        `${this.logPrefix}: Failed to parse VaultAuxiliary eventKey`,
        {
          eventKey,
          pool: poolAddress,
          error,
        },
      )
      return
    }
    switch (eventKeyString) {
      case 'AmpUpdateStarted': {
        const [startValue, endValue, startTime, endTime] = decodeAbiParameters(
          getAbiItem({
            abi: BALANCERV3_STABLE_POOL_ABI,
            name: 'AmpUpdateStarted',
          }).inputs,
          eventData,
        )

        if (poolTracker.status === PoolStatus.AddingPool) {
          if (!poolTracker.ampUpdateEntries) {
            poolTracker.ampUpdateEntries = []
          }
          poolTracker.ampUpdateEntries.push({
            startValue: startValue,
            endValue: endValue,
            startTime: startTime,
            endTime: endTime,
            blockNumber,
          })
          return
        }

        if (blockNumber <= poolTracker.latestSnapshotBlock) {
          return
        }

        poolTracker.core.setAmplificationParameterChange(
          startValue,
          endValue,
          startTime,
          endTime,
        )
        break
      }

      case 'AmpUpdateStopped': {
        const [currentValue] = decodeAbiParameters(
          getAbiItem({
            abi: BALANCERV3_STABLE_POOL_ABI,
            name: 'AmpUpdateStopped',
          }).inputs,
          eventData,
        )

        if (poolTracker.status === PoolStatus.AddingPool) {
          if (!poolTracker.ampUpdateEntries) {
            poolTracker.ampUpdateEntries = []
          }
          poolTracker.ampUpdateEntries.push({
            startValue: currentValue,
            endValue: currentValue,
            startTime: 0n,
            endTime: 0n,
            blockNumber,
          })
          return
        }

        if (blockNumber <= poolTracker.latestSnapshotBlock) {
          return
        }

        poolTracker.core.handleAmplificationValueStopped(currentValue)
        break
      }

      default:
        logger.debug(`${this.logPrefix}: Unknown VaultAuxiliary event key`, {
          eventKey: eventKeyString,
          pool: poolTracker.address,
        })
    }
  }

  private handlePoolPausedStateChanged(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker,
    args: EventTypes<
      typeof BALANCERV3_VAULT_ABI
    >['PoolPausedStateChanged']['args'],
    _blockNumber: number,
  ) {
    const paused = args.paused
    if (paused && poolTracker.status === PoolStatus.ValidPool) {
      this.poolMap.set(poolTracker.address, {
        status: PoolStatus.NoPool,
      })
    }
  }

  private async addPoolByLog(
    poolAddress: Address,
    factory: FactoryBalancerV3,
    blockNumber: number,
  ) {
    const existingTracker = this.poolMap.get(poolAddress)
    if (existingTracker && existingTracker.status !== PoolStatus.NoPool) {
      logger.debug(`${this.logPrefix}: Pool ${poolAddress} already tracked`)
      return
    }

    const [poolTypeErr, poolType] = await this.fetchPoolType(
      factory,
      poolAddress,
    )

    if (poolTypeErr || poolType !== SupportedPoolTypes.Stable) {
      logger.debug(
        `${this.logPrefix}: Pool ${poolAddress} is not a stable pool (type: ${poolType})`,
      )
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    this.poolMap.set(poolAddress, {
      status: PoolStatus.AddingPool,
      factory,
      address: poolAddress,
      swapEntries: [],
      liquidityEntries: [],
    })

    const [err, data] = await this.queryOnChainData(poolAddress, factory)

    const poolTracker = this.poolMap.get(poolAddress)
    if (!poolTracker || poolTracker.status !== PoolStatus.AddingPool) return

    if (err || !data) {
      logger.warning(
        `${this.logPrefix}: Failed to query pool data for ${poolAddress}`,
        err,
      )
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    const patchedData = this.patchOnChainData(poolTracker, data)

    if (!patchedData) {
      logger.warning(
        `${this.logPrefix}: Failed to patch pool data for ${poolAddress}`,
      )
      this.poolMap.set(poolAddress, {
        status: PoolStatus.IgnorePool,
      })
      return
    }

    const poolCore = new BalV3StablePoolCore(patchedData)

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
      poolType: SupportedPoolTypes.Stable,
    })

    logger.extractorInfo(
      `BalancerV3: Pool added by registration ${poolAddress} ${poolCore.tokens.map((t) => t.symbol).join(', ')}`,
    )
  }

  protected async queryOnChainData(
    poolAddress: Address,
    factory: FactoryBalancerV3,
  ): SafePromise<
    (BalV3StablePoolConstructorParams & { blockNumber: number }) | undefined
  > {
    const [resultsErr, resultsResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: [
          // Vault calls
          {
            address: factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getPoolTokenInfo',
            args: [poolAddress],
          },
          {
            address: factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getPoolTokenRates',
            args: [poolAddress],
          },
          {
            address: factory.vault,
            abi: BALANCERV3_VAULT_EXENSION_ABI,
            functionName: 'getStaticSwapFeePercentage',
            args: [poolAddress],
          },
          // Pool calls
          {
            address: poolAddress,
            abi: BALANCERV3_STABLE_POOL_ABI,
            functionName: 'getAmplificationState',
          },
          // surge
          {
            address: factory.surgeHookAddress,
            abi: BALANCERV3_SURGE_HOOK_ABI,
            functionName: 'getMaxSurgeFeePercentage',
            args: [poolAddress],
          },
          {
            address: factory.surgeHookAddress,
            abi: BALANCERV3_SURGE_HOOK_ABI,
            functionName: 'getSurgeThresholdPercentage',
            args: [poolAddress],
          },
        ],
      }),
    )

    if (resultsErr) {
      return safeError(resultsErr)
    }

    const { blockNumber, results: resultsData } = resultsResponse
    const [
      [tokens, tokenInfos, rawBalances],
      [_decimalScalingFactors, tokenRates],
      swapFeePercentage,
      [amplificationState, ampPrecision],
      maxSurgeFeePercentage,
      surgeThresholdPercentage,
    ] = resultsData

    // Get known tokens
    const knownTokens = (
      await Promise.all(tokens.map((t) => this.tokenManager.findToken(t)))
    )
      .map((t) => t?.toRToken)
      .filter((kt) => !!kt)

    if (knownTokens.length !== tokens.length) {
      logger.warning(`${this.logPrefix}: Pool could not find all tokens`)
      return safeResult(undefined)
    }

    return safeResult({
      vault: factory.vault,
      aggregatorRouter: factory.aggregatorRouter,
      poolAddress,
      tokens: knownTokens,
      fee: swapFeePercentage,
      reserves: [...rawBalances],
      ampPrecision,
      startAmplificationValue: amplificationState.startValue,
      endAmplificationValue: amplificationState.endValue,
      startAmplificationChangeTime: BigInt(amplificationState.startTime),
      endAmplificationChangeTime: BigInt(amplificationState.endTime),
      tokenRates: [...tokenRates],
      tokenRatesProviders: [
        ...tokenInfos.map(({ rateProvider }) => rateProvider),
      ],
      blockNumber: Number(blockNumber),
      maxSurgeFeePercentage,
      surgeThresholdPercentage,
    })
  }

  protected patchOnChainData(
    addingPoolTracker: Extract<
      ValidOrUpdatingOrAddingPoolTracker,
      { status: PoolStatus.AddingPool }
    > &
      StableAddingFields,
    data: BalV3StablePoolConstructorParams & { blockNumber: number },
  ): (BalV3StablePoolConstructorParams & { blockNumber: number }) | undefined {
    const patchedData = { ...data }
    const fetchBlockNumber = data.blockNumber

    if (addingPoolTracker.liquidityEntries) {
      for (const entry of addingPoolTracker.liquidityEntries) {
        if (entry.blockNumber > fetchBlockNumber) {
          for (
            let i = 0;
            i < entry.deltas.length && i < patchedData.reserves.length;
            i++
          ) {
            patchedData.reserves[i] += entry.deltas[i]
          }
        }
      }
    }

    if (
      addingPoolTracker.feeEntry &&
      addingPoolTracker.feeEntry.blockNumber > fetchBlockNumber
    ) {
      patchedData.fee = addingPoolTracker.feeEntry.fee
    }

    if (addingPoolTracker.ampUpdateEntries) {
      const latestAmpUpdate = addingPoolTracker.ampUpdateEntries
        .filter(
          (e: { blockNumber: number }) => e.blockNumber > fetchBlockNumber,
        )
        .sort(
          (a: { blockNumber: number }, b: { blockNumber: number }) =>
            b.blockNumber - a.blockNumber,
        )[0]

      if (latestAmpUpdate) {
        patchedData.startAmplificationValue = latestAmpUpdate.startValue
        patchedData.endAmplificationValue = latestAmpUpdate.endValue
        patchedData.startAmplificationChangeTime = latestAmpUpdate.startTime
        patchedData.endAmplificationChangeTime = latestAmpUpdate.endTime
      }
    }

    if (addingPoolTracker.tokenRateEntries) {
      const latestRateUpdate = addingPoolTracker.tokenRateEntries
        .filter(
          (e: { blockNumber: number }) => e.blockNumber > fetchBlockNumber,
        )
        .sort(
          (a: { blockNumber: number }, b: { blockNumber: number }) =>
            b.blockNumber - a.blockNumber,
        )[0]

      if (latestRateUpdate) {
        patchedData.tokenRates = latestRateUpdate.rates
      }
    }

    for (const swap of addingPoolTracker.swapEntries) {
      if (swap.blockNumber > fetchBlockNumber) {
        const tokenInIndex = patchedData.tokens.findIndex((t) =>
          isAddressEqual(t.address as Address, swap.tokenIn),
        )
        const tokenOutIndex = patchedData.tokens.findIndex((t) =>
          isAddressEqual(t.address as Address, swap.tokenOut),
        )

        if (tokenInIndex !== -1 && tokenOutIndex !== -1) {
          patchedData.reserves[tokenInIndex] += swap.amountIn
          patchedData.reserves[tokenOutIndex] -= swap.amountOut
        }
      }
    }

    return patchedData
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

    const [err, poolData] = await this.queryOnChainData(
      poolTracker.address,
      poolTracker.factory,
    )

    if (err) {
      logger.error(
        `${this.logPrefix}: Error updating pool data-${poolTracker.address}`,
        err,
      )
      return
    }

    if (!poolData) {
      logger.warning(
        `${this.logPrefix}: Pool not found-${poolTracker.address} on fetchLatestPool`,
      )
      return
    }

    if (poolTracker.status !== PoolStatus.UpdatingPool) return

    poolTracker.core.updateCore(poolData)

    poolTracker.status = PoolStatus.ValidPool

    poolTracker.latestSnapshotBlock = poolData.blockNumber
  }

  public getPoolCodes(
    core: BalV3StablePoolCore,
    provider: ChainLiquidityProviders<BalancerV3SupportedChainIds>,
  ): BalancerV3StablePoolCode[] {
    const pools: BalancerV3StablePoolCode[] = []
    if (!core.invariantCache) return []

    // Create a pool for each token pair
    for (let i = 0; i < core.tokens.length; ++i) {
      for (let j = i + 1; j < core.tokens.length; ++j) {
        pools.push(
          new BalancerV3StablePoolCode(
            new BalV3StableRPool(
              core,
              i,
              j,
              routeGasEstimates.BALANCER_V3_STABLE_SWAP,
              routeGasEstimates.BALANCER_V3_STABLE_SWAP,
            ),
            provider,
            'BalancerV3',
          ),
        )
      }
    }

    return pools
  }

  public getPoolsForTokens(tokens: Token[]): {
    prefetched: BalancerV3StablePoolCode[]
    fetching: Promise<BalancerV3StablePoolCode[]>
  } {
    const tokenPairs = tokens.flatMap((tokenA, i) =>
      tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )

    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  getPoolsBetweenTokenSets(
    tokensA: Token[],
    tokensB: Token[],
  ): {
    prefetched: BalancerV3StablePoolCode[]
    fetching: Promise<BalancerV3StablePoolCode[]>
  } {
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokenPairs),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  private getPrefetchedPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): BalancerV3StablePoolCode[] {
    let prefetched: BalancerV3StablePoolCode[] = []

    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]
      const pools = Array.from(this.poolMap.values())
        .filter(readyForRouting)
        .filter(({ core }) => {
          return (
            core.tokens.find((t) =>
              isAddressEqual(t.address, token0.address),
            ) &&
            core.tokens.find((t) => isAddressEqual(t.address, token1.address))
          )
        })
        .flatMap(({ core, factory }) =>
          this.getPoolCodes(core, factory.provider),
        )
      prefetched = prefetched.concat(pools)
    }

    return prefetched
  }

  private async queryPoolsMetadata(
    factory: FactoryBalancerV3,
  ): SafePromise<BalancerV3Pool[]> {
    const query = `
      query PoolGetPools($where: GqlPoolFilter) {
        poolGetPools(where: $where) {
          id
          poolTokens {
            address
          }
          type
          address
        }
      }
    `

    const variables = {
      where: {
        chainIn: getChainFilterForSubgraph(
          this.client.chain?.id as BalancerV3SupportedChainIds,
        ),
        poolTypeIn: BalancerV3SubgraphPoolType.STABLE,
      },
    }

    const request = new Request(factory.subgraphUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    })

    const [err, res] = await reliableFetchJson(
      balancerV3PoolsResponseSchema,
      request,
    )

    if (err) {
      logger.error(`${this.logPrefix}: Failed to query pools metadata`, err)
      return safeError(err)
    }

    return safeResult(res.data.poolGetPools)
  }

  private async getFetchingPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): Promise<BalancerV3StablePoolCode[]> {
    const allPoolsMetadata = await Promise.all(
      this.factories.map(async (factory) => {
        const [err, pools] = await this.queryPoolsMetadata(factory)
        return {
          factory,
          pools: err ? [] : pools,
          error: err,
        }
      }),
    )

    const eligiblePools: {
      pool: BalancerV3Pool
      factory: FactoryBalancerV3
    }[] = []

    for (let [token0, token1] of tokenPairs) {
      ;[token0, token1] = token0.sortsBefore(token1)
        ? [token0, token1]
        : [token1, token0]

      for (const { pools, factory, error } of allPoolsMetadata) {
        if (error) {
          logger.debug(
            `${this.logPrefix}: Error fetching pools for factory ${factory.provider}`,
            error,
          )
          continue
        }

        for (const pool of pools) {
          const hasToken0 = pool.poolTokens.some(({ address }) =>
            isAddressEqual(address, token0.address),
          )
          const hasToken1 = pool.poolTokens.some(({ address }) =>
            isAddressEqual(address, token1.address),
          )

          if (hasToken0 && hasToken1 && pool.type === 'STABLE') {
            const existingTracker = this.poolMap.get(pool.address as Address)
            if (
              !existingTracker ||
              existingTracker.status === PoolStatus.NoPool
            ) {
              eligiblePools.push({ pool, factory })
            }
          }
        }
      }
    }

    eligiblePools.forEach(({ pool, factory }) => {
      this.poolMap.set(pool.address, {
        status: PoolStatus.AddingPool,
        address: pool.address,
        swapEntries: [],
        liquidityEntries: [],
        factory,
      })
    })

    const poolsWithData = await Promise.all(
      eligiblePools.map(async ({ pool, factory }) => {
        const [err, poolData] = await this.queryOnChainData(
          pool.address,
          factory,
        )

        if (err || !poolData) {
          logger.warning(
            `${this.logPrefix}: Failed to fetch on-chain data for pool ${pool.address}`,
            err,
          )
          this.poolMap.set(pool.address as Address, {
            status: PoolStatus.NoPool,
          })
          return null
        }

        return {
          pool,
          poolData,
          factory,
        }
      }),
    )

    const poolCodes: BalancerV3StablePoolCode[] = []

    for (const data of poolsWithData) {
      if (!data) continue

      const { pool, poolData, factory } = data
      const existingTracker = this.poolMap.get(pool.address)

      if (existingTracker?.status !== PoolStatus.AddingPool) continue

      const patchedPoolData = this.patchOnChainData(existingTracker, poolData)

      if (!patchedPoolData) {
        logger.debug(
          `${this.logPrefix}: Failed to patch on-chain data for pool ${pool.address}`,
        )
        this.poolMap.set(pool.address, {
          status: PoolStatus.NoPool,
        })
        continue
      }

      const { blockNumber: latestBlock, ...onChainData } = patchedPoolData
      const poolCore = new BalV3StablePoolCore(onChainData)

      this.poolMap.set(pool.address, {
        status: PoolStatus.ValidPool,
        latestSnapshotBlock: latestBlock,
        core: poolCore,
        factory,
        address: pool.address,
      })

      this.poolPermanentCache.add({
        address: toLowerCaseAddress(pool.address),
        vault: toLowerCaseAddress(factory.vault),
        poolType: SupportedPoolTypes.Stable,
      })

      logger.extractorInfo(
        `BalancerV3: Pool discovered ${factory.provider} ${pool.address} ${poolData.tokens.map((t) => t.symbol).join(', ')}`,
      )

      const codes = this.getPoolCodes(poolCore, factory.provider)
      poolCodes.push(...codes)
    }

    return poolCodes
  }

  public getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) ?? 0
      tokenMap.set(token as Token, num + 1)
    }

    Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .forEach(({ core }) => {
        core.tokens.forEach(add)
      })
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const cachedPools: Set<string> = new Set()
    const cachedRecords = await this.poolPermanentCache.getAllRecords()
    const promises = cachedRecords.map(async (r) => {
      if (cachedPools.has(r.address.toLowerCase())) return
      cachedPools.add(r.address.toLowerCase())
      try {
        await this.addPool(r)
      } catch (e) {
        logger.extractorError(
          `${this.logPrefix}: Pool ${r.address} reading from cache failed`,
          e,
        )
      }
    })

    logger.info(
      `${this.logPrefix}: ${cachedPools.size} pools were taken from cache`,
    )
    await Promise.allSettled(promises)
    logger.extractorInfo(
      `${this.logPrefix}: BalancerV3Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms and ${this.poolMap.size} pools)`,
    )

    await this.fetchLatestPools()
    this.started = true
  }

  private async addPool(poolCoreMetadata: PoolCoreMetadata) {
    const poolTracker = this.poolMap.get(poolCoreMetadata.address)

    if (
      poolTracker &&
      ![PoolStatus.NoPool, PoolStatus.IgnorePool].includes(poolTracker.status)
    ) {
      return
    }

    // Use the first available factory for cached pools
    // In practice, you might want to store factory info in cache metadata
    const factory = this.factoryMap.get(poolCoreMetadata.vault)
    if (!factory) {
      logger.warning(
        `${this.logPrefix}: No factories available for pool ${poolCoreMetadata.address}`,
      )
      return
    }

    this.poolMap.set(poolCoreMetadata.address, {
      status: PoolStatus.AddingPool,
      factory,
      address: poolCoreMetadata.address,
      swapEntries: [],
      liquidityEntries: [],
    })

    const [poolOnChainDataErr, poolOnChainData] = await this.queryOnChainData(
      poolCoreMetadata.address,
      factory,
    )

    if (poolOnChainDataErr || !poolOnChainData) {
      logger.warning(
        `${this.logPrefix}: Pool error-${poolCoreMetadata.address} on addPool`,
        poolOnChainDataErr,
      )
      return
    }

    const { blockNumber: latestBlock, ...onChainData } = poolOnChainData

    const poolTrackerAfter = this.poolMap.get(poolCoreMetadata.address)
    if (poolTrackerAfter?.status !== PoolStatus.AddingPool) return

    this.poolMap.set(poolCoreMetadata.address, {
      status: PoolStatus.ValidPool,
      latestSnapshotBlock: latestBlock,
      core: new BalV3StablePoolCore(onChainData),
      factory,
      address: poolCoreMetadata.address,
    })

    this.poolPermanentCache.add({
      vault: toLowerCaseAddress(factory.vault),
      address: toLowerCaseAddress(poolCoreMetadata.address),
      poolType: poolCoreMetadata.poolType,
    })

    logger.extractorInfo(
      `BalancerV3: Pool added from cache ${poolCoreMetadata.poolType} ${poolCoreMetadata.address} ${onChainData.tokens.map((t) => t.symbol).join(', ')}`,
    )
  }

  getCurrentPoolCodes(): BalancerV3StablePoolCode[] {
    return Array.from(this.poolMap.values())
      .filter(readyForRouting)
      .filter(({ core }) => {
        const factory = this.factoryMap.get(core.vault)

        return factory?.allowedPools.some((a) =>
          isAddressEqual(a, core.poolAddress),
        )
      })
      .map(({ core, factory }) => {
        return this.getPoolCodes(core, factory.provider)
      })
      .filter((p) => !!p)
      .flat()
  }

  getMemoryUsage() {
    const poolCount = this.poolMap.size
    const validPools = Array.from(this.poolMap.values()).filter(
      readyForRouting,
    ).length
    const factoryCount = this.factories.length

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      validPools,
      factoryCount,
      cacheSize: null,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce<
      Record<string, number>
    >((acc, pool) => {
      const status = pool.status || 'unknown'
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        factoryCount: this.factories.length,
        cacheSize: null,
        started: this.started,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
