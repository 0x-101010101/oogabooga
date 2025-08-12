import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  ChainId,
  containsToken,
  ST_HYPE,
  type Token,
  ValantisPoolCode,
} from '@oogabooga/graph'
import { ValantisRPool } from '@oogabooga/graph/tines'
import type { EventType, LogFilter2, TokenManager } from 'src'
import { stakingManagerAbi, validatorManagerAbi } from 'src/Khype/abi'
import { KHypeEventsAbi } from 'src/Khype/KhypeEvents'
import {
  decodeEventLog,
  erc20Abi,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import {
  valantisStepWiseFeeModuleAbi,
  valantisWithdrawalModuleAbi,
} from './abi'
import { valantisSoverignPoolAbi } from './abi/soverign-pool.abi'
import type { FactoryValantis, ValantisPoolState } from './types'
import {
  ValantisEventsAbi,
  ValantisSoverignPoolEventsAbi,
} from './ValantisEvents'

export class ValantisExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  readonly factories: FactoryValantis[]
  started = false

  pools = new AddressMap<ValantisPoolState>()

  constructor(
    client: PublicClient,
    factories: FactoryValantis[],
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factories = factories

    logFilter.addFilter(ValantisEventsAbi, (logs) => {
      if (!logs) {
        this.addOrUpdateVaultFromFactories()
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
        `Valantis Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('Valantis Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (log.removed) {
      // Should be applied to specific vault
      this.addOrUpdateVaultFromFactories()
      return 'eventRemoved'
    }

    const pool = this.pools.get(log.address)

    if (!pool) return 'eventUnknown'

    const stakingManagers = this.factories.map((f) => f.stakingAccountant)
    const validatorManagers = this.factories.map((f) => f.validatorManager)

    if (stakingManagers.includes(log.address)) {
      const { args, eventName } = decodeEventLog({
        abi: KHypeEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'StakeReceived': {
          const before = pool.totalStaked

          pool.totalStaked += args.amount
          this.pools.set(log.address, pool)
          logger.info('KHype Extractor: Stake Added', args.amount)

          if (pool.totalStaked < 0n) {
            logger.extractorError(
              `Valantis negative slashing,  ${before} ${JSON.stringify(args)} ${JSON.stringify(pool)}`,
            )
            this.addOrUpdateVaultFromFactories()
          }
          return 'eventKnown'
        }
        case 'WithdrawalConfirmed': {
          const before = pool.totalClaimed

          pool.totalClaimed += args.amount
          this.pools.set(log.address, pool)
          logger.info('KHype Extractor: Stake removed', args.amount)

          if (pool.totalClaimed < 0n) {
            logger.extractorError(
              `Valantis negative slashing,  ${before} ${JSON.stringify(args)} ${JSON.stringify(pool)}`,
            )
            this.addOrUpdateVaultFromFactories()
          }
          return 'eventKnown'
        }
      }
    }
    if (validatorManagers.includes(log.address)) {
      const { args, eventName } = decodeEventLog({
        abi: KHypeEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'SlashingEventReported': {
          const before = pool.totalSlashing

          pool.totalSlashing += args.amount
          this.pools.set(log.address, pool)
          logger.info('KHype Extractor: Stake Added', args.amount)

          if (pool.totalSlashing < 0n) {
            logger.extractorError(
              `Valantis negative slashing,  ${before} ${JSON.stringify(args)} ${JSON.stringify(pool)}`,
            )
            this.addOrUpdateVaultFromFactories()
          }
          return 'eventKnown'
        }
        case 'RewardEventReported': {
          const before = pool.totalRewards
          pool.totalRewards += args.amount
          this.pools.set(log.address, pool)
          logger.info('KHype Extractor: Stake removed', args.amount)

          if (pool.totalRewards < 0n) {
            logger.extractorError(
              `Valantis negative rewards, ${before} ${JSON.stringify(args)} ${JSON.stringify(pool)}`,
            )
            this.addOrUpdateVaultFromFactories()
          }
          return 'eventKnown'
        }
      }
    }

    const { args, eventName } = decodeEventLog({
      abi: ValantisSoverignPoolEventsAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'Swap': {
        const before = { reserve0: pool.reserve0, reserve1: pool.reserve1 }
        if (args.isZeroToOne) {
          pool.reserve0 += args.amountIn
          pool.reserve1 -= args.amountOut
        } else {
          pool.reserve0 -= args.amountOut
          pool.reserve1 += args.amountIn
        }

        if (pool.reserve0 < 0n || pool.reserve1 < 0n) {
          logger.extractorError(
            `Valantis negative reserves,  ${JSON.stringify(before)} ${JSON.stringify(args)} ${JSON.stringify(pool)}`,
          )
        }
        this.pools.set(log.address, pool)
        return 'eventKnown'
      }
      // Enforces exhaustive switch
      default:
        throw eventName satisfies never
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addOrUpdateVaultFromFactories()

    this.started = true

    logger.info(
      `Valantis Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.pools.size} pools`,
    )
  }

  private async addOrUpdateVaultFromFactories() {
    return Promise.all(
      this.factories.map((factory) => this.upsertVaultDataOnChain(factory)),
    )
  }

  private async upsertVaultDataOnChain(factory: FactoryValantis) {
    const [
      tokens,
      reserves,
      fees,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      getToken0FeeInBips,
      totalStaked,
      totalClaimed,
      totalSlashing,
      totalRewards,
      totalSupply,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: factory.soverignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getTokens',
        },
        {
          address: factory.soverignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getReserves',
        },
        {
          address: factory.soverignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getPoolManagerFees',
        },
        {
          address: factory.withdrawalModule,
          abi: valantisWithdrawalModuleAbi,
          functionName: 'amountToken1LendingPool',
        },
        {
          address: factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'minThresholdToken1',
        },
        {
          address: factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'maxThresholdToken1',
        },
        {
          address: factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'getToken0FeeInBips',
        },
        {
          address: factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalStaked',
        },
        {
          address: factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalClaimed',
        },
        {
          address: factory.validatorManager,
          abi: validatorManagerAbi,
          functionName: 'totalSlashing',
        },
        {
          address: factory.validatorManager,
          abi: validatorManagerAbi,
          functionName: 'totalRewards',
        },
        {
          address: factory.vaultAsset,
          abi: erc20Abi,
          functionName: 'totalSupply',
        },
      ],
    })

    const [reserve0, reserve1] = reserves
    const [token0Address, token1Address] = tokens

    const token0 = this.tokenManager.getKnownToken(token0Address)
    const token1 = this.tokenManager.getKnownToken(token1Address)

    if (!token0) {
      throw new Error(`Valantis Extractor: unknown token0 ${token0Address}`)
    }
    if (!token1) {
      throw new Error(`Valantis Extractor: unknown token1 ${token1Address}`)
    }
    this.pools.set(factory.soverignPool, {
      address: factory.soverignPool,
      token0: token0.toRToken,
      token1: token1.toRToken,
      reserve0,
      reserve1,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      feeStepsBitwise: getToken0FeeInBips,
      totalStaked,
      totalClaimed,
      totalSlashing,
      totalRewards,
      totalSupply,
      singleSidedFee: isAddressEqual(
        token0.address,
        ST_HYPE[ChainId.HYPER_EVM].address,
      ),
    })

    return { token0, token1, reserve0, reserve1, fees }
  }

  private getPoolCode(pool: ValantisPoolState): ValantisPoolCode {
    return new ValantisPoolCode(
      new ValantisRPool(
        pool.address,
        pool.token0,
        pool.token1,
        pool.reserve0,
        pool.reserve1,
        pool.amountToken1LendingPool,
        pool.minThresholdToken1,
        pool.maxThresholdToken1,
        pool.singleSidedFee,
        pool.totalStaked,
        pool.totalClaimed,
        pool.totalSlashing,
        pool.totalRewards,
        pool.totalSupply,
        pool.feeStepsBitwise,
      ),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: ValantisPoolCode[]
    fetching: Promise<ValantisPoolCode | undefined>[]
  } {
    const prefetched = this.pools
      .values()
      .filter(
        (p) =>
          (containsToken(tokens0, p.token0) &&
            containsToken(tokens1, p.token1)) ||
          (containsToken(tokens1, p.token0) &&
            containsToken(tokens0, p.token1)),
      )
      .map((pool) => this.getPoolCode(pool))
      .toArray()

    return {
      prefetched,
      fetching: [],
    }
  }

  getCurrentPoolCodes(): ValantisPoolCode[] {
    return this.pools
      .values()
      .map((poolState) => this.getPoolCode(poolState))
      .toArray()
  }

  isStarted(): boolean {
    return this.started
  }
}
