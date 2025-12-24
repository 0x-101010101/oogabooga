import {
  AddressMap,
  multicallWithBlock,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph'
import { LHypePoolCode } from '@oogabooga/graph/src/router/pool-codes/LHypePool'
import { LHypeRPool } from '@oogabooga/graph/tines'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
  zeroAddress,
} from 'viem'
import type { EventType } from '../Bex'
import type { LogFilter2 } from '../LogFilter2'
import type { TokenManager } from '../TokenManager'
import { lHyppeAccountantAbi } from './abis'
import { rateProviderAbi } from './abis/rateProvider.abi'
import { LHypeEvents } from './LHypeEvents'
import type { FactoryLHype, LHypePoolState } from './types'

export class LHypeExtractor {
  readonly client: PublicClient
  readonly factory: FactoryLHype
  readonly logFilter: LogFilter2
  readonly tokenManager: TokenManager
  pools = new AddressMap<LHypePoolState>()
  started = false

  constructor(
    client: PublicClient,
    factory: FactoryLHype,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.logFilter = logFilter
    this.client = client
    this.factory = factory
    this.tokenManager = tokenManager

    logFilter.addFilter(LHypeEvents, (logs) => {
      if (!logs) {
        logger.warning(
          'Lhype Extractor: Log collecting failed. Pools refetching',
        )

        return this.updatePools()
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
        `LHype Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('LHype Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    if (log.removed) {
      this.updatePools()
    }

    if (isAddressEqual(log.address, this.factory.accountant)) {
      const { eventName, args } = decodeEventLog({
        abi: lHyppeAccountantAbi,
        data: log.data,
        topics: log.topics,
      })
      if (eventName === 'ExchangeRateUpdated') {
        if (!this.pools) {
          logger.warning(
            'LHype Extractor: Cannot update exchange rate - state is not initialized',
          )
          return 'eventIgnore'
        }

        for (const pool of this.pools.values()) {
          if (log.blockNumber >= pool.blockNumber) {
            pool.accountantExchangeRate = args?.newRate
            pool.blockNumber = log.blockNumber
          }
        }
        logger.debug('Lhype Extractor: Exchange Rate Updated')
        return 'eventKnown'
      }
    }

    return 'eventIgnore'
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()

    this.started = true

    logger.info(
      `LHYPE Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
  }

  private async fetchPoolsStates() {
    const poolStates = new AddressMap<LHypePoolState>()

    const token1 = this.tokenManager.getKnownToken(this.factory.LHYPE)
    if (!token1) {
      return safeError(
        new Error(`LHype Extractor: unknown asset token ${zeroAddress}`),
      )
    }

    for (const token0 of [
      this.factory.WHYPE,
      // this.factory.KHYPE
    ]) {
      const tokenObj0 = this.tokenManager.getKnownToken(token0)
      if (!tokenObj0) {
        return safeError(
          new Error(`LHype Extractor: unknown asset token ${token0}`),
        )
      }

      const [poolStateErr, poolState] = await this.fetchPoolOnchain(tokenObj0)

      if (poolStateErr) {
        return safeError(poolStateErr)
      }

      if (!poolState) {
        return safeError(
          new Error(
            `LHype Extractor: failed to fetch pool state for token ${token0}`,
          ),
        )
      }

      poolStates.set(tokenObj0.address, {
        token0: tokenObj0.toRToken,
        token1: token1.toRToken,
        address: this.factory.depositor,
        ...poolState,
      })
    }

    return safeResult(poolStates)
  }

  private async addPoolsFromFactory() {
    const [err, pools] = await this.fetchPoolsStates()
    if (err) {
      return safeError(err)
    }

    this.pools = pools

    return safeResult(undefined)
  }

  private async updatePools() {
    await this.addPoolsFromFactory()
  }

  private async fetchPoolOnchain(token0: Token) {
    const [resultsErr, resultsResponse] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: [
          {
            address: this.factory.accountant,
            abi: lHyppeAccountantAbi,
            functionName: 'accountantState',
          },
          {
            address: this.factory.accountant,
            abi: lHyppeAccountantAbi,
            functionName: 'rateProviderData',
            args: [token0.address],
          },
        ],
      }),
    )

    if (resultsErr) {
      return safeError(resultsErr)
    }

    const {
      blockNumber,
      results: [accountantState, rateProviderData],
    } = resultsResponse

    const rateProviderDataContract = rateProviderData[1]
    const exchangeRateInQuoteDecimals =
      rateProviderDataContract === zeroAddress
        ? 0n
        : await this.client.readContract({
            address: rateProviderDataContract,
            abi: rateProviderAbi,
            functionName: 'getRate',
          })

    const accountantExchangeRate = accountantState[3]

    return safeResult({
      blockNumber,
      accountantExchangeRate,
      token0RateData: {
        isPeggedToBase: rateProviderData[0],
        exchangeRateInQuoteDecimals: exchangeRateInQuoteDecimals,
      },
    })
  }

  private getPoolCode(state: LHypePoolState) {
    return new LHypePoolCode(
      new LHypeRPool({
        address: state.address,
        token0: state.token0,
        token1: state.token1,
        accountantExchangeRate: state.accountantExchangeRate,
        exchangeRateInQuoteDecimals:
          state.token0RateData.exchangeRateInQuoteDecimals,
        isPeggedToBase: state.token0RateData.isPeggedToBase ? 1 : 0,
      }),
    )
  }

  getCurrentPoolCodes() {
    return Array.from(this.pools.values()).map((pool) => this.getPoolCode(pool))
  }

  isStarted() {
    return this.started
  }
}
