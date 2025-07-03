import { logger } from '@oogabooga/core/logger'
import { type Token, ValantisPoolCode, containsToken } from '@oogabooga/graph'
import { ValantisRPool } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import type { EventType, LogFilter2, TokenManager } from 'src'
import {
  type Log,
  type PublicClient,
  decodeEventLog,
  isAddressEqual,
} from 'viem'
import {
  ValantisEventsAbi,
  ValantisSoverignPoolEventsAbi,
} from './ValantisEvents'
import {
  valantisStepWiseFeeModuleAbi,
  valantisWithdrawalModuleAbi,
} from './abi'
import { valantisSoverignPoolAbi } from './abi/soverign-pool.abi'
import type { FactoryValantis, ValantisPoolState } from './types'

export class ValantisExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  readonly factory: FactoryValantis

  poolState?: ValantisPoolState

  constructor(
    client: PublicClient,
    factory: FactoryValantis,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    logFilter.addFilter(ValantisEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'Valantis Extractor: Log collecting failed. Pools refetching',
        )
        return this.updatePool()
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
    if (!this.poolState) {
      logger.warning('Valantis Extractor: Vault state is not initialized', {
        log,
      })
      return 'eventIgnore'
    }
    if (log.removed) {
      // Should be applied to specific vault
      this.updatePool()
      return 'eventRemoved'
    }

    if (isAddressEqual(log.address, this.poolState.address)) {
      const { args, eventName } = decodeEventLog({
        abi: ValantisSoverignPoolEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'Swap': {
          if (args.isZeroToOne) {
            this.poolState.reserve0 = this.poolState.reserve0 + args.amountIn
            this.poolState.reserve1 = this.poolState.reserve1 - args.amountOut
          } else {
            this.poolState.reserve0 = this.poolState.reserve0 - args.amountOut
            this.poolState.reserve1 = this.poolState.reserve1 + args.amountIn
          }
          logger.info('Valantis Extractor: Reserves updated')
          return 'eventKnown'
        }
      }
    }

    return 'eventIgnore'
  }

  private async updatePool() {
    if (!this.poolState) {
      logger.warning(
        'OriV2Ext: Cannot update vault as it is not initialized yet',
      )
      return
    }

    await this.queryVaultDataOnChain(this.factory.soverignPool)
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addVaultFromFactory()

    logger.info(
      `Valantis Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultFromFactory() {
    await this.queryVaultDataOnChain(this.factory.soverignPool)
  }

  private async queryVaultDataOnChain(pool: Address) {
    const [
      tokens,
      reserves,
      fees,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: pool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getTokens',
        },
        {
          address: pool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getReserves',
        },
        {
          address: pool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getPoolManagerFees',
        },
        {
          address: this.factory.withdrawalModule,
          abi: valantisWithdrawalModuleAbi,
          functionName: 'amountToken1LendingPool',
        },
        {
          address: this.factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'minThresholdToken1',
        },
        {
          address: this.factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'maxThresholdToken1',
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
    this.poolState = {
      address: pool,
      token0: token0.toRToken,
      token1: token1.toRToken,
      reserve0,
      reserve1,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
    }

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
    if (!this.poolState) {
      return {
        prefetched: [],
        fetching: [],
      }
    }
    if (
      containsToken(tokens0, this.poolState.token0) &&
      containsToken(tokens1, this.poolState.token1)
    ) {
      return {
        prefetched: [this.getPoolCode(this.poolState)],
        fetching: [],
      }
    }

    if (
      containsToken(tokens1, this.poolState.token0) &&
      containsToken(tokens0, this.poolState.token1)
    ) {
      return {
        prefetched: [this.getPoolCode(this.poolState)],
        fetching: [],
      }
    }
    return {
      prefetched: [],
      fetching: [],
    }
  }

  getCurrentPoolCodes(): ValantisPoolCode[] {
    return this.poolState ? [this.getPoolCode(this.poolState)] : []
  }

  isStarted(): boolean {
    return this.poolState !== undefined
  }
}
