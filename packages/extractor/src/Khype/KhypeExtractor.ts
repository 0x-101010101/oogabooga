import { loopInterval } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { containsToken, KHypePoolCode, type Token } from '@oogabooga/graph'
import { KhypeRPool } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  erc20Abi,
  isAddressEqual,
  type Log,
  type PublicClient,
  zeroAddress,
} from 'viem'
import type {
  EventType,
  FactoryKHype,
  KhypePoolState,
  LogFilter2,
  TokenManager,
} from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { stakingManagerAbi, validatorManagerAbi } from './abi'
import { KHypeEventsAbi } from './KhypeEvents'

export class KhypeExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  private readonly memoryProfiler = new MemoryProfiler('KhypeExtractor')

  readonly factory: FactoryKHype

  vaultState?: KhypePoolState

  constructor(
    client: PublicClient,
    factory: FactoryKHype,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    logFilter.addFilter(KHypeEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'KHype Extractor: Log collecting failed. Pools refetching',
        )
        // Currently applying for single, because there is only 1 vault
        return this.updateVault()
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
        `KHype Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })

    loopInterval(async () => {
      if (!this.vaultState) return
      const totalSupply = await this.client.readContract({
        address: this.factory.khype,
        abi: erc20Abi,
        functionName: 'totalSupply',
      })
      if (this.vaultState.tokenSupply !== totalSupply) {
        this.vaultState.tokenSupply = totalSupply
      }
    }, this.factory.supplyUpdateInterval)
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('KHype Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (!this.vaultState) {
      logger.warning('KHype Extractor: Vault state is not initialized', {
        log,
      })
      return 'eventIgnore'
    }
    if (log.removed) {
      // Should be applied to specific vault
      this.updateVault()
    }

    if (isAddressEqual(log.address, this.factory.stakingManager)) {
      const { args, eventName } = decodeEventLog({
        abi: KHypeEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'StakeReceived': {
          this.vaultState.totalStaked += args.amount
          logger.info('KHype Extractor: Stake Added', args.amount)
          return 'eventKnown'
        }
        case 'WithdrawalConfirmed': {
          this.vaultState.totalClaimed += args.amount
          logger.info('KHype Extractor: Stake removed', args.amount)
          return 'eventKnown'
        }
      }
    }
    if (isAddressEqual(log.address, this.factory.validatorManager)) {
      const { args, eventName } = decodeEventLog({
        abi: KHypeEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'SlashingEventReported': {
          this.vaultState.totalSlashing += args.amount
          logger.info('KHype Extractor: Stake Added', args.amount)
          return 'eventKnown'
        }
        case 'RewardEventReported': {
          this.vaultState.totalRewards += args.amount
          logger.info('KHype Extractor: Stake removed', args.amount)
          return 'eventKnown'
        }
      }
    }

    return 'eventIgnore'
  }

  private async updateVault() {
    if (!this.vaultState) {
      logger.warning(
        'KHype Extractor: Cannot update vault as it is not initialized yet',
      )
      return
    }

    const newVaultState = await this.queryVaultDataOnChain(
      this.factory.stakingManager,
    )

    this.vaultState = {
      ...this.vaultState,
      ...newVaultState,
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addVaultFromFactory()

    logger.info(
      `OpenStateExtractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultFromFactory() {
    if (!this.client.chain?.id) {
      throw new Error('chain id is undefined')
    }
    const token0 = this.tokenManager.getKnownToken(this.factory.whype)
    if (!token0)
      throw new Error(`KHype Extractor: unknown asset token ${zeroAddress}`)

    const token1 = this.tokenManager.getKnownToken(this.factory.khype)
    if (!token1)
      throw new Error(`KHype Extractor: unknown asset token ${zeroAddress}`)

    const newVaultState = await this.queryVaultDataOnChain(
      this.factory.stakingManager,
    )

    this.vaultState = {
      token0: token0.toRToken,
      token1: token1.toRToken,
      address: this.factory.stakingManager,
      ...newVaultState,
    }
  }

  private async queryVaultDataOnChain(vault: Address) {
    const [
      totalStaked,
      totalClaimed,
      minStakeAmount,
      maxStakeAmount,
      totalSlashing,
      totalRewards,
      totalSupply,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: vault,
          abi: stakingManagerAbi,
          functionName: 'totalStaked',
        },
        {
          address: vault,
          abi: stakingManagerAbi,
          functionName: 'totalClaimed',
        },
        {
          address: vault,
          abi: stakingManagerAbi,
          functionName: 'minStakeAmount',
        },
        {
          address: vault,
          abi: stakingManagerAbi,
          functionName: 'maxStakeAmount',
        },
        {
          address: this.factory.validatorManager,
          abi: validatorManagerAbi,
          functionName: 'totalSlashing',
        },
        {
          address: this.factory.validatorManager,
          abi: validatorManagerAbi,
          functionName: 'totalRewards',
        },
        {
          address: this.factory.khype,
          abi: erc20Abi,
          functionName: 'totalSupply',
        },
      ],
    })

    return {
      totalStaked,
      totalClaimed,
      minStakeAmount,
      maxStakeAmount,
      totalSlashing,
      totalRewards,
      tokenSupply: totalSupply,
    }
  }

  private getPoolCode(vault: KhypePoolState): KHypePoolCode {
    return new KHypePoolCode(
      new KhypeRPool({
        address: vault.address,
        token0: vault.token0,
        token1: vault.token1,
        totalStaked: vault.totalStaked,
        tokenSupply: vault.tokenSupply,
        totalClaimed: vault.totalClaimed,
        minStakeAmount: vault.minStakeAmount,
        maxStakeAmount: vault.maxStakeAmount,
        totalSlashing: vault.totalSlashing,
        totalRewards: vault.totalRewards,
      }),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: KHypePoolCode[]
    fetching: Promise<KHypePoolCode | undefined>[]
  } {
    if (!this.vaultState) {
      return {
        prefetched: [],
        fetching: [],
      }
    }
    if (
      containsToken(tokens0, this.vaultState.token0) &&
      containsToken(tokens1, this.vaultState.token1)
    ) {
      return {
        prefetched: [this.getPoolCode(this.vaultState)],
        fetching: [],
      }
    }

    if (
      containsToken(tokens1, this.vaultState.token0) &&
      containsToken(tokens0, this.vaultState.token1)
    ) {
      return {
        prefetched: [this.getPoolCode(this.vaultState)],
        fetching: [],
      }
    }
    return {
      prefetched: [],
      fetching: [],
    }
  }

  getCurrentPoolCodes(): KHypePoolCode[] {
    return this.vaultState ? [this.getPoolCode(this.vaultState)] : []
  }

  isStarted(): boolean {
    return this.vaultState !== undefined
  }

  getMemoryUsage() {
    const vaultCount = this.vaultState ? 1 : 0

    return this.memoryProfiler.getMemoryUsage(vaultCount)
  }

  getDetailedMemoryAnalysis() {
    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.vaultState ? 1 : 0,
      this.vaultState ? { active: 1 } : { loading: 0 },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
