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
import type { EventType } from 'src'
import type { LogFilter2 } from 'src/LogFilter2'
import type { TokenManager } from 'src/TokenManager'
import invariant from 'tiny-invariant'
import {
  type Address,
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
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

  protected async queryOnChainData(
    poolAddress: Address,
    factory: FactoryBalancerV2,
  ): SafePromise<
    (BalV2FXPoolCoreConstructorParams & { blockNumber: number }) | undefined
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

    const [poolTokensErr, poolTokensResult] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: [
          {
            address: factory.vault,
            abi: BALANCERV2_VAULT_ABI,
            functionName: 'getPoolTokens',
            args: [poolId],
          },
        ],
      }),
    )

    if (poolTokensErr) return safeError(poolTokensErr)
    const { blockNumber, results: poolTokensData } = poolTokensResult
    let [tokens, [...reserves]] = poolTokensData[0]

    logger.debug('Successfully fetched vault poolTokens', {
      tokens,
      reserves,
      blockNumber,
    })

    if (tokens.length !== 2) {
      logger.error(
        `${this.logPrefix}: Fx pool token count different than expected`,
      )
      return safeResult(undefined)
    }

    const [fxPoolErr, fxPoolResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        blockNumber,
        contracts: [
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'curve',
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'assimilator',
            args: [tokens[0]],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'assimilator',
            args: [tokens[1]],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'derivatives',
            args: [0n],
          },
          {
            address: poolAddress,
            abi: FX_POOL_ABI,
            functionName: 'derivatives',
            args: [1n],
          },
        ],
      }),
    )

    if (fxPoolErr) return safeError(fxPoolErr)

    const { results: fxPoolResults } = fxPoolResponse
    const [
      [...curve],
      baseAssimilator,
      quoteAssimilator,
      baseToken,
      quoteToken,
    ] = fxPoolResults

    logger.debug('Successfully fetched curve and assimilator', {
      curve,
      baseAssimilator,
      quoteAssimilator,
    })

    if (!baseAssimilator || !quoteAssimilator) {
      logger.info(`${this.logPrefix}: Assimilator not found-${poolId}`)
      return safeResult(undefined)
    }

    if (!baseToken || !quoteToken) {
      logger.info(`${this.logPrefix}: Derivatives not found-${poolId}`)
      return safeResult(undefined)
    }

    const baseTokenIndex = tokens.findIndex((t) => isAddressEqual(t, baseToken))
    const quoteTokenIndex = tokens.findIndex((t) =>
      isAddressEqual(t, quoteToken),
    )

    if (baseTokenIndex === -1 || quoteTokenIndex === -1) {
      logger.warning(`${this.logPrefix}: FX pool could derivatives don't match`)
      return safeResult(undefined)
    }

    if (quoteTokenIndex === 0 && baseTokenIndex === 1) {
      // we need to shuffle them so quoteToken is always on the second position
      tokens = [tokens[1], tokens[0]]
      reserves = [reserves[1], reserves[0]]
    }

    const knownTokens = (
      await Promise.all(tokens.map((t) => this.tokenManager.findToken(t)))
    )
      .map((t) => t?.toRToken)
      .filter((kt) => !!kt)

    if (knownTokens.length !== tokens.length) {
      logger.warning(`${this.logPrefix}: FX pool could not find all tokens`)
      return safeResult(undefined)
    }

    if (!curve) {
      logger.info(`${this.logPrefix}: Curve not found-${poolId}`)
      return safeResult(undefined)
    }

    const [alpha, beta, delta, epsilon, lambda] = curve

    logger.debug('Greeks: ', {
      alpha,
      beta,
      delta,
      epsilon,
      lambda,
    })

    const [oraclesErr, oraclesResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        blockNumber,
        contracts: [
          {
            address: baseAssimilator,
            abi: ASSIMILATOR_ABI,
            functionName: 'oracle',
          },
          {
            address: quoteAssimilator,
            abi: ASSIMILATOR_ABI,
            functionName: 'oracle',
          },
        ],
      }),
    )

    if (oraclesErr) return safeError(oraclesErr)

    const { results: oracles } = oraclesResponse
    const [baseOracle, quoteOracle] = oracles

    logger.debug('Successfully fetched oracles', { baseOracle, quoteOracle })

    const [oraclesDataErr, oraclesDataResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        blockNumber,
        contracts: [
          {
            address: baseOracle,
            abi: ORACLE_ABI,
            functionName: 'latestRoundData',
          },
          {
            address: quoteOracle,
            abi: ORACLE_ABI,
            functionName: 'latestRoundData',
          },
          {
            address: baseOracle,
            abi: ORACLE_ABI,
            functionName: 'decimals',
          },
          {
            address: quoteOracle,
            abi: ORACLE_ABI,
            functionName: 'decimals',
          },
        ],
      }),
    )

    if (oraclesDataErr) return safeError(oraclesDataErr)

    const { results: oraclesData } = oraclesDataResponse
    const [
      [...[, baseAnswer]],
      [...[, quoteAnswer]],
      baseDecimals,
      quoteDecimals,
    ] = oraclesData

    logger.debug('Successfully fetched oracles data', {
      baseAnswer,
      quoteAnswer,
      baseDecimals,
      quoteDecimals,
    })

    await this.registerOracleAggregators(
      tokens[0],
      tokens[1],
      baseOracle,
      quoteOracle,
      blockNumber,
    )

    return safeResult({
      fee: 0n,
      blockNumber: Number(blockNumber),
      vault: factory.vault,
      tokens: knownTokens,
      poolId,
      reserves,
      alpha,
      beta,
      lambda,
      delta,
      epsilon,
      tokenFxOracleDecimals: [baseDecimals, quoteDecimals],
      tokenLatestFxPrices: [baseAnswer, quoteAnswer],
    })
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

    invariant(poolTracker.core instanceof BalV2FXPoolCore)

    poolTracker.core.updateGreeks({ alpha, beta, delta, epsilon, lambda })
    poolTracker.latestBlock = blockNumber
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
        invariant(value.core instanceof BalV2FXPoolCore)
        logger.debug(`PoolTracker ${value.address} status: ${value.status}`, {
          oldValue: value.core.tokenLatestFxPrices,
        })
        value.core.updatePrice(Array.from(tokenSet), args.current)
        logger.debug(`PoolTracker ${value.address} status: ${value.status}`, {
          newValue: value.core.tokenLatestFxPrices,
        })
        value.latestBlock = blockNumber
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
    let latestBlockNumber = data.blockNumber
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
      latestBlockNumber = Math.max(
        latestBlockNumber,
        addingPoolTracker.parametersEntry.blockNumber,
      )
    }

    if (Array.isArray(addingPoolTracker.fxOraclePrice)) {
      for (const entry of addingPoolTracker.fxOraclePrice) {
        if (entry.blockNumber > data.blockNumber) {
          const tokenSet = this.tokenOracleAggregatorMap.get(entry.oracle)
          invariant(tokenSet, `${this.logPrefix}: Token set not found`)
          patchedData.tokenLatestFxPrices.push(entry.price)

          Array.from(tokenSet).forEach((tokenAddress) => {
            const tokenIndex = patchedData.tokens.findIndex(({ address }) =>
              isAddressEqual(address as Address, tokenAddress),
            )
            if (tokenIndex !== -1) {
              patchedData.tokenLatestFxPrices[tokenIndex] = entry.price
            }
          })
          latestBlockNumber = Math.max(latestBlockNumber, entry.blockNumber)
        }
      }
    }

    return {
      ...patchedData,
      blockNumber: Math.max(patchedData.blockNumber, latestBlockNumber),
    }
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
}
