import {
  AddressMap,
  AddressSet,
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  type BalancerV2SupportedChainIds,
  BalV2FxPoolPoolCode,
  type ChainLiquidityProviders,
  routeGasEstimates,
} from '@oogabooga/graph'
import {
  BalV2FXPoolCore,
  type BalV2FXPoolCoreConstructorParams,
  BalV2FXRPool,
  type BalV2PoolCore,
} from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType } from '../'
import type { LogFilter2 } from '../LogFilter2'
import type { TokenManager } from '../TokenManager'
import { BALANCERV2_BASE_POOL_ABI } from './abi/BalancerV2BasePool.abi'
import { FxAggregatorAbi, FxPoolAbi } from './abi/BalancerV2Event.abi'
import { FX_POOL_ABI } from './abi/BalancerV2FxPool.abi'
import { BALANCERV2_VAULT_ABI } from './abi/BalancerV2Vault.abi'
import { ASSIMILATOR_ABI } from './abi/FxAssimilator.abi'
import { ORACLE_ABI } from './abi/FxOracle.abi'
import { BalancerV2ExtractorPoolBase } from './BalancerV2ExtractorPoolBase'
import {
  type EventHandlerMap,
  type EventTypes,
  type FactoryBalancerV2,
  type FXAddingFields,
  PoolStatus,
  SupportedPoolTypes,
  type ValidOrUpdatingOrAddingPoolTracker,
} from './types'

export class BalancerV2ExtractorFxPool extends BalancerV2ExtractorPoolBase<
  typeof FxPoolAbi,
  BalV2FXPoolCoreConstructorParams,
  BalV2FXRPool,
  FXAddingFields
> {
  protected _specificHandlers: EventHandlerMap<typeof FxPoolAbi, FXAddingFields>
  protected poolType = SupportedPoolTypes.FX
  private readonly tokenOracleAggregatorMap: AddressMap<AddressSet> =
    new AddressMap<AddressSet>()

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
      'BalancerV2(FX)',
      tokenManager,
    )

    this._specificHandlers = {
      ParametersSet: this.handleParametersSet.bind(this),
    }
    // we do this in order not have pool tracker event handlers for oracle aggregators
    this.logFilter.addFilter([...FxPoolAbi, ...FxAggregatorAbi], (logs) => {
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
        `${this.logPrefix}:: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  processSpecificLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: [...FxPoolAbi, ...FxAggregatorAbi],
      data: log.data,
      topics: log.topics,
    })

    if (log.blockNumber === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })

      return 'eventUnknown'
    }

    if (eventName === 'AnswerUpdated') {
      logger.debug('Received aggregator price update')
      // we do this because events are not coming from the pool
      if (this.tokenOracleAggregatorMap.has(log.address)) {
        this.handleAnswerUpdated(log.address, args, Number(log.blockNumber))

        return 'eventKnown'
      }

      return 'eventIgnore'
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

  async registerOracleAggregators(
    baseToken: Address,
    quoteToken: Address,
    baseOracle: Address,
    quoteOracle: Address,
    blockNumber: bigint,
  ) {
    const [aggregatorsDataErr, aggregatorsDataResponse] = await safeReliableTry(
      () =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            {
              address: baseOracle,
              abi: ORACLE_ABI,
              functionName: 'aggregator',
            },
            {
              address: quoteOracle,
              abi: ORACLE_ABI,
              functionName: 'aggregator',
            },
          ],
        }),
    )

    if (aggregatorsDataErr) return safeError(aggregatorsDataErr)

    const { results: aggregatorsData } = aggregatorsDataResponse
    const [baseAggregator, quoteAggregator] = aggregatorsData

    logger.debug('Successfully fetched aggregators', {
      baseAggregator,
      quoteAggregator,
    })

    this.registerTokenAggregator(baseAggregator, baseToken)
    this.registerTokenAggregator(quoteAggregator, quoteToken)
  }

  private registerTokenAggregator(aggregator: Address, token: Address) {
    const tokenSet = this.tokenOracleAggregatorMap.get(aggregator)

    if (tokenSet) {
      logger.debug('Set aggregator for token', { aggregator, token })
      tokenSet.add(token)
      return
    }

    this.tokenOracleAggregatorMap.set(aggregator, new AddressSet([token]))

    logger.debug('Set aggregator for token', { aggregator, token })
  }

  handleParametersSet(
    poolTracker: ValidOrUpdatingOrAddingPoolTracker<FXAddingFields>,
    {
      alpha,
      beta,
      delta,
      epsilon,
      lambda,
    }: EventTypes<typeof FxPoolAbi>['ParametersSet']['args'],
    blockNumber: number,
  ) {
    if (poolTracker.status === PoolStatus.AddingPool) {
      poolTracker.parametersEntry = {
        alpha,
        beta,
        delta,
        epsilon,
        lambda,
        blockNumber,
      }

      return
    }

    if (blockNumber <= poolTracker.latestSnapshotBlock) {
      return
    }

    invariant(poolTracker.core instanceof BalV2FXPoolCore)

    poolTracker.core.updateGreeks({ alpha, beta, delta, epsilon, lambda })
  }

  handleAnswerUpdated(
    logAddress: Address,
    args: EventTypes<typeof FxAggregatorAbi>['AnswerUpdated']['args'],
    blockNumber: number,
  ) {
    const tokenSet = this.tokenOracleAggregatorMap.get(logAddress)

    invariant(tokenSet, `${this.logPrefix}: Token set not found`)

    for (const value of this.poolMap.values()) {
      logger.debug(`PoolTracker status`, value.status)
      if (
        value.status === PoolStatus.NoPool ||
        value.status === PoolStatus.IgnorePool
      ) {
        continue
      }

      if (value.status !== PoolStatus.AddingPool) {
        if (blockNumber <= value.latestSnapshotBlock) {
          continue
        }
        invariant(value.core instanceof BalV2FXPoolCore)
        logger.debug(`PoolTracker ${value.address} status: ${value.status}`, {
          oldValue: value.core.tokenLatestFxPrices,
        })
        value.core.updatePrice(Array.from(tokenSet), args.current)
        logger.debug(`PoolTracker ${value.address} status: ${value.status}`, {
          newValue: value.core.tokenLatestFxPrices,
        })
      } else {
        if (Array.isArray(value.fxOraclePrice)) {
          value.fxOraclePrice.push({
            price: args.current,
            oracle: logAddress,
            blockNumber,
          })
        } else {
          value.fxOraclePrice = [
            {
              price: args.current,
              oracle: logAddress,
              blockNumber,
            },
          ]
        }
      }
    }
  }

  protected override patchOnChainData(
    addingPoolTracker: Extract<
      ValidOrUpdatingOrAddingPoolTracker<FXAddingFields>,
      { status: PoolStatus.AddingPool }
    >,
    data: BalV2FXPoolCoreConstructorParams & { blockNumber: number },
  ): (BalV2FXPoolCoreConstructorParams & { blockNumber: number }) | undefined {
    const patchedData = super.patchOnChainData(addingPoolTracker, data)
    if (patchedData === undefined) {
      return patchedData
    }

    if (
      addingPoolTracker.parametersEntry &&
      addingPoolTracker.parametersEntry.blockNumber > data.blockNumber
    ) {
      patchedData.alpha = addingPoolTracker.parametersEntry.alpha
      patchedData.beta = addingPoolTracker.parametersEntry.beta
      patchedData.delta = addingPoolTracker.parametersEntry.delta
      patchedData.epsilon = addingPoolTracker.parametersEntry.epsilon
      patchedData.lambda = addingPoolTracker.parametersEntry.lambda
      patchedData.blockNumber = addingPoolTracker.parametersEntry.blockNumber
    }

    if (Array.isArray(addingPoolTracker.fxOraclePrice)) {
      for (const entry of addingPoolTracker.fxOraclePrice) {
        if (entry.blockNumber > data.blockNumber) {
          const tokenSet = this.tokenOracleAggregatorMap.get(entry.oracle)
          invariant(tokenSet, `${this.logPrefix}: Token set not found`)

          Array.from(tokenSet).forEach((tokenAddress) => {
            const tokenIndex = patchedData.tokens.findIndex(({ address }) =>
              isAddressEqual(address as Address, tokenAddress),
            )
            if (tokenIndex !== -1) {
              patchedData.tokenLatestFxPrices[tokenIndex] = entry.price
            }
          })
        }
      }
    }

    return patchedData
  }

  protected getPoolCodes(
    core: BalV2PoolCore,
    provider: ChainLiquidityProviders<BalancerV2SupportedChainIds>,
  ): BalV2FxPoolPoolCode[] {
    const pools: BalV2FxPoolPoolCode[] = []

    for (let i = 0; i < core.tokens.length; ++i)
      for (let j = i + 1; j < core.tokens.length; ++j)
        pools.push(
          new BalV2FxPoolPoolCode(
            new BalV2FXRPool(
              core as BalV2FXPoolCore,
              i,
              j,
              routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
              routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
            ),
            provider,
          ),
        )

    return pools
  }
  protected createPoolCore(
    params: BalV2FXPoolCoreConstructorParams,
  ): BalV2PoolCore {
    return new BalV2FXPoolCore({
      ...params,
      alpha: BalV2FXPoolCore.convertFromQ64Math(params.alpha),
      beta: BalV2FXPoolCore.convertFromQ64Math(params.beta),
      lambda: BalV2FXPoolCore.convertFromQ64Math(params.lambda),
      delta: BalV2FXPoolCore.convertFromQ64Math(params.delta),
      epsilon: BalV2FXPoolCore.convertFromQ64Math(params.epsilon),
    })
  }

  protected async queryOnChainData(
    pools: Array<{ poolAddress: Address; factory: FactoryBalancerV2 }>,
  ): SafePromise<
    Map<
      Address,
      (BalV2FXPoolCoreConstructorParams & { blockNumber: number }) | undefined
    >
  > {
    if (pools.length === 0) {
      return safeResult(new Map())
    }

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

    const { blockNumber, results: poolIdsResults } = poolIdsResponse

    const allValidPools = pools.map(({ poolAddress, factory }, index) => ({
      poolAddress,
      factory,
      poolId: poolIdsResults[index],
      index,
    }))

    if (allValidPools.length === 0) {
      return safeResult(new Map())
    }

    const [poolTokensErr, poolTokensResult] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        blockNumber,
        contracts: allValidPools.map(({ factory, poolId }) => ({
          address: factory.vault,
          abi: BALANCERV2_VAULT_ABI,
          functionName: 'getPoolTokens' as const,
          args: [poolId],
        })),
      }),
    )

    if (poolTokensErr) {
      return safeError(poolTokensErr)
    }

    const { results: poolTokensData } = poolTokensResult

    const validPoolsWithTokens: Array<{
      poolAddress: Address
      factory: FactoryBalancerV2
      poolId: `0x${string}`
      tokens: readonly Address[]
      reserves: readonly bigint[]
    }> = []

    allValidPools.forEach((pool, index) => {
      const poolTokensResult = poolTokensData[index] as readonly [
        readonly Address[],
        readonly bigint[],
        bigint,
      ]
      if (poolTokensResult) {
        const [tokens, reserves] = poolTokensResult
        if (tokens.length === 2) {
          validPoolsWithTokens.push({
            ...pool,
            tokens,
            reserves,
          })
        } else {
          logger.error(
            `${this.logPrefix}: Fx pool token count different than expected for ${pool.poolAddress}`,
          )
        }
      }
    })

    if (validPoolsWithTokens.length === 0) {
      return safeResult(new Map())
    }

    const [fxPoolErr, fxPoolResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        blockNumber,
        batchSize: this.multicallBatchSize,
        contracts: validPoolsWithTokens.flatMap(({ poolAddress, tokens }) => [
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'curve' as const,
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'assimilator' as const,
            args: [tokens[0]],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'assimilator' as const,
            args: [tokens[1]],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'derivatives' as const,
            args: [0n],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'derivatives' as const,
            args: [1n],
          },
        ]),
      }),
    )

    if (fxPoolErr) {
      return safeError(fxPoolErr)
    }

    const { results: fxPoolResults } = fxPoolResponse

    const validPoolsWithFxData: Array<{
      poolAddress: Address
      factory: FactoryBalancerV2
      poolId: `0x${string}`
      tokens: Address[]
      reserves: bigint[]
      curve: readonly bigint[]
      baseAssimilator: Address
      quoteAssimilator: Address
    }> = []

    validPoolsWithTokens.forEach((pool, poolIndex) => {
      const baseIndex = poolIndex * 5
      const curve = fxPoolResults[baseIndex] as readonly bigint[]
      const baseAssimilator = fxPoolResults[baseIndex + 1] as Address
      const quoteAssimilator = fxPoolResults[baseIndex + 2] as Address
      const baseToken = fxPoolResults[baseIndex + 3] as Address
      const quoteToken = fxPoolResults[baseIndex + 4] as Address

      if (!baseAssimilator || !quoteAssimilator || !baseToken || !quoteToken) {
        return
      }

      const baseTokenIndex = pool.tokens.findIndex((t) =>
        isAddressEqual(t, baseToken),
      )
      const quoteTokenIndex = pool.tokens.findIndex((t) =>
        isAddressEqual(t, quoteToken),
      )

      if (baseTokenIndex === -1 || quoteTokenIndex === -1) {
        logger.warning(`${this.logPrefix}: FX pool derivatives don't match`)
        return
      }

      let finalTokens = [...pool.tokens]
      let finalReserves = [...pool.reserves]

      if (quoteTokenIndex === 0 && baseTokenIndex === 1) {
        finalTokens = [pool.tokens[1], pool.tokens[0]]
        finalReserves = [pool.reserves[1], pool.reserves[0]]
      }

      validPoolsWithFxData.push({
        poolAddress: pool.poolAddress,
        factory: pool.factory,
        poolId: pool.poolId,
        tokens: finalTokens,
        reserves: finalReserves,
        curve,
        baseAssimilator,
        quoteAssimilator,
      })
    })

    if (validPoolsWithFxData.length === 0) {
      return safeResult(new Map())
    }

    const [oraclesErr, oraclesResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        blockNumber,
        contracts: validPoolsWithFxData.flatMap(
          ({ baseAssimilator, quoteAssimilator }) => [
            {
              address: baseAssimilator,
              abi: ASSIMILATOR_ABI,
              functionName: 'oracle' as const,
            },
            {
              address: quoteAssimilator,
              abi: ASSIMILATOR_ABI,
              functionName: 'oracle' as const,
            },
          ],
        ),
      }),
    )

    if (oraclesErr) {
      return safeError(oraclesErr)
    }

    const { results: oracleResults } = oraclesResponse

    const allOracleData: Array<{
      poolIndex: number
      baseOracle: Address
      quoteOracle: Address
    }> = []

    validPoolsWithFxData.forEach((_, poolIndex) => {
      const baseOracle = oracleResults[poolIndex * 2]
      const quoteOracle = oracleResults[poolIndex * 2 + 1]

      if (baseOracle && quoteOracle) {
        allOracleData.push({
          poolIndex,
          baseOracle,
          quoteOracle,
        })
      }
    })

    const allTokensSet = new Set<Address>()
    for (const pool of validPoolsWithFxData) {
      for (const token of pool.tokens) {
        allTokensSet.add(token)
      }
    }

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

    const [oraclesDataErr, oraclesDataResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        batchSize: this.multicallBatchSize,
        blockNumber,
        contracts: allOracleData.flatMap(({ baseOracle, quoteOracle }) => [
          {
            address: baseOracle,
            abi: ORACLE_ABI,
            functionName: 'latestRoundData' as const,
          },
          {
            address: quoteOracle,
            abi: ORACLE_ABI,
            functionName: 'latestRoundData' as const,
          },
          {
            address: baseOracle,
            abi: ORACLE_ABI,
            functionName: 'decimals' as const,
          },
          {
            address: quoteOracle,
            abi: ORACLE_ABI,
            functionName: 'decimals' as const,
          },
        ]),
      }),
    )

    if (oraclesDataErr) {
      return safeError(oraclesDataErr)
    }

    const { results: oraclesDataResults } = oraclesDataResponse

    const resultMap = new AddressMap<
      (BalV2FXPoolCoreConstructorParams & { blockNumber: number }) | undefined
    >()

    for (let i = 0; i < allOracleData.length; i++) {
      const { poolIndex } = allOracleData[i]
      const pool = validPoolsWithFxData[poolIndex]
      if (!pool) continue

      const baseIndex = i * 4
      const baseLatestRoundData = oraclesDataResults[baseIndex] as readonly [
        bigint,
        bigint,
        bigint,
        bigint,
        bigint,
      ]
      const quoteLatestRoundData = oraclesDataResults[
        baseIndex + 1
      ] as readonly [bigint, bigint, bigint, bigint, bigint]
      const baseDecimals = oraclesDataResults[baseIndex + 2] as number
      const quoteDecimals = oraclesDataResults[baseIndex + 3] as number

      if (!baseLatestRoundData || !quoteLatestRoundData) {
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      const [, baseAnswer] = baseLatestRoundData
      const [, quoteAnswer] = quoteLatestRoundData

      const knownTokens = pool.tokens
        .map((t) => tokenMap.get(t))
        .filter((t) => !!t)
      if (knownTokens.length !== pool.tokens.length) {
        logger.warning(`${this.logPrefix}: FX pool could not find all tokens`)
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      if (!pool.curve) {
        logger.info(`${this.logPrefix}: Curve not found-${pool.poolId}`)
        resultMap.set(pool.poolAddress, undefined)
        continue
      }

      const [alpha, beta, delta, epsilon, lambda] = pool.curve

      resultMap.set(pool.poolAddress, {
        fee: 0n,
        blockNumber: Number(blockNumber),
        vault: pool.factory.vault,
        tokens: knownTokens,
        poolId: pool.poolId,
        reserves: [...pool.reserves],
        alpha,
        beta,
        lambda,
        delta,
        epsilon,
        tokenFxOracleDecimals: [baseDecimals, quoteDecimals],
        tokenLatestFxPrices: [baseAnswer, quoteAnswer],
      })

      const oracleData = allOracleData[i]
      if (oracleData) {
        await this.registerOracleAggregators(
          pool.tokens[0],
          pool.tokens[1],
          oracleData.baseOracle,
          oracleData.quoteOracle,
          blockNumber,
        )
      }
    }

    return safeResult(resultMap)
  }
}
