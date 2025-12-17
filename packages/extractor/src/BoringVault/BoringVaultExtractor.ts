import { multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { BoringVaultPoolCode } from '@oogabooga/graph/router/pool-codes/BoringVaultPool'
import { BoringVaultRPool } from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '..'
import { AccountantAbi } from './abi/Accountant.abi'
import { BoringVaultEventsAbi } from './BoringVaultEvents'
import type { BoringVaultState, FactoryBoringVault } from './types'

export class BoringVaultExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager

  factories: FactoryBoringVault[]
  // mapping from {token0, token1} to pool state
  poolState: Map<string, BoringVaultState> = new Map()
  latestUpdateBlock = 0n
  logFilter: LogFilter2

  constructor(
    client: PublicClient,
    factories: FactoryBoringVault[],
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factories = factories
    logFilter.addFilter(BoringVaultEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'BoringVault Extractor: Log collecting failed. Pools refetching',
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
        `BoringVault Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private async refreshRates() {
    const contractsCalls = this.poolState
      .values()
      .toArray()
      .map(
        (pool) =>
          ({
            address: pool.accountant,
            abi: AccountantAbi,
            functionName: 'getRateInQuoteSafe',
            args: [pool.token0.address],
          }) as const,
      )

    const { results, blockNumber } = await multicallWithBlock(this.client, {
      contracts: contractsCalls,
      allowFailure: false,
    })

    if (this.latestUpdateBlock >= blockNumber) {
      logger.info(`BoringVault Extractor: outdated block ${blockNumber}`)
      return
    }

    const zip = _.zip(this.poolState.values().toArray(), results)

    for (const [pool, rate] of zip) {
      if (!rate) {
        logger.warning('BoringVault Extractor: Rate not found', {
          pool: pool,
        })
        continue
      }
      pool.quoteRate = Number(rate)
      const poolKey = this.getPoolKey(pool.token0.address, pool.sharesToken)
      this.poolState.set(poolKey, pool)
    }

    this.latestUpdateBlock = blockNumber
  }

  private getPoolKey(token0: Address, sharesToken: Address): string {
    return `${token0.toLowerCase()},${sharesToken.toLowerCase()}`
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('BoringVault Extractor: Log blockNumber is null', {
        log,
      })
      return 'eventIgnore'
    }

    const { eventName } = decodeEventLog({
      abi: BoringVaultEventsAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'ExchangeRateUpdated': {
        // try to find pools with this accountant
        const validTrackedPool = this.poolState
          .values()
          .toArray()
          .find((pool) => isAddressEqual(pool.accountant, log.address))
        if (!validTrackedPool) {
          return 'eventIgnore'
        }

        // this is an unawaited async call,
        // but it will resolve eventually and populate the poolState
        this.refreshRates()

        return 'eventKnown'
      }
      default: {
        return 'eventUnknown'
      }
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addVaultsFromFactory()

    logger.info(
      `BoringVault Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultsFromFactory() {
    for (const vault of this.factories) {
      if (!vault.depositorContract && !vault.teller) {
        throw new Error(
          'BoringVault Extractor: Either depositorContract or teller must be set',
        )
      }
      const token1 = await this.tokenManager.findToken(vault.sharesToken)
      if (!token1) {
        logger.warning('BoringVault Extractor: Could not shares token', {
          vault: vault,
          sharesToken: vault.sharesToken,
        })
        continue
      }
      const contractsCalls = vault.depositAsset.map(
        (depositAsset) =>
          ({
            address: vault.accountant,
            abi: AccountantAbi,
            functionName: 'getRateInQuote',
            args: [depositAsset],
          }) as const,
      )

      const results = await this.client.multicall({
        contracts: contractsCalls,
        allowFailure: false,
      })

      const zip = _.zip(vault.depositAsset, results)

      for (const [depositAsset, exchangeRate] of zip) {
        const token0Known = await this.tokenManager.findToken(depositAsset)
        if (!token0Known) {
          logger.warning('BoringVault Extractor: Could not find token', {
            vault: vault,
            token0: depositAsset,
            sharesToken: vault.sharesToken,
          })
          continue
        }
        const poolKey = this.getPoolKey(token0Known.address, vault.sharesToken)
        this.poolState.set(poolKey, {
          sharesToken: vault.sharesToken,
          token0: token0Known.toRToken,
          token1: token1.toRToken,
          quoteRate: Number(exchangeRate),
          usesDepositorContract: !!vault.depositorContract,
          interactionContract: vault.depositorContract || vault.teller,
          accountant: vault.accountant,
          decimals: vault.decimals,
          depositGasEstimate: vault.depositGasEstimate,
          liquidityProvider: vault.liquidityProvider,
        })
      }
    }
  }

  private getPoolCode(vault: BoringVaultState): BoringVaultPoolCode {
    return new BoringVaultPoolCode(
      new BoringVaultRPool({
        token0: vault.token0,
        token1: vault.token1,
        quoteRate: vault.quoteRate,
        depositGasEstimate: vault.depositGasEstimate,
      }),
      vault.liquidityProvider,
      vault.interactionContract,
      vault.usesDepositorContract,
    )
  }

  getCurrentPoolCodes(): BoringVaultPoolCode[] {
    const pools = this.poolState.values().toArray()
    return pools.map((p) => this.getPoolCode(p))
  }

  isStarted(): boolean {
    return this.poolState.size > 0
  }
}
