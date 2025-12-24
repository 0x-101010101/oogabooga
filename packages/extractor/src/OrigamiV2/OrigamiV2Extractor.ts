import { getBlockNumberCall } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  containsToken,
  OrigamiV2PoolCode,
  routeGasEstimates,
  type Token,
} from '@oogabooga/graph'
import {
  ERC4626SupportedDirection,
  OrigamiV2RPool,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler.js'
import {
  OrigamiV2EventsAbi,
  OrigamiV2ManagerEventsAbi,
  OrigamiV2VaultEventsAbi,
} from './OrigamiV2Events'
import { OrigamiV2ManagerAbi, OrigamiV2VaultAbi } from './OrigamiV2VaultAbi'
import type { FactoryOrigamiV2, OrigamiV2VaultState } from './types'

const VESTING_DURATION = 600 // 60s * 10 = 10 min
const FEE_DENOMINATION = 10_000

export class OrigamiV2Extractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  readonly factory: FactoryOrigamiV2

  vaultState?: OrigamiV2VaultState

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('OrigamiV2Extractor')

  constructor(
    client: PublicClient,
    factory: FactoryOrigamiV2,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    logFilter.addFilter(OrigamiV2EventsAbi, (logs) => {
      if (!logs) {
        logger.warning('OriV2Ext: Log collecting failed. Pools refetching')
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
        `OriV2Ext: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('OriV2Ext: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (!this.vaultState) {
      logger.warning('OriV2Ext: Vault state is not initialized', { log })
      return 'eventIgnore'
    }
    if (log.removed) {
      // Should be applied to specific vault
      this.updateVault()
      return 'eventRemoved'
    }
    if (log.blockNumber <= this.vaultState.latestBlock) {
      return 'eventIgnore'
    }

    if (isAddressEqual(log.address, this.vaultState.vault.address as Address)) {
      const { args, eventName } = decodeEventLog({
        abi: OrigamiV2VaultEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'ManagerSet': {
          this.vaultState.manager = args.manager
          logger.warning('OriV2Ext: Manager updated', args.manager)
          return 'eventKnown'
        }
      }
    }

    if (isAddressEqual(log.address, this.vaultState.manager)) {
      const { args, eventName } = decodeEventLog({
        abi: OrigamiV2ManagerEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'FeeBpsSet': {
          if (args.depositFeeBps > 0) {
            logger.warning(
              'OriV2Ext: Deposit fee has been set, none expected as it is constant',
            )
          }
          this.vaultState.withdrawalFee =
            args.withdrawalFeeBps / FEE_DENOMINATION
          return 'eventKnown'
        }
        case 'AssetWithdrawn': {
          this.updateVault()
          return 'eventKnown'
        }
        case 'AssetStaked': {
          this.updateVault()
          return 'eventKnown'
        }
      }
    }

    return 'eventIgnore'
  }

  private async updateVault() {
    if (!this.vaultState) {
      logger.warning(
        'OriV2Ext: Cannot update vault as it is not initialized yet',
      )
      return
    }

    const newVaultState = await this.queryVaultDataOnChain(
      this.factory.vault,
      this.vaultState?.manager,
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
      `OrigamiV2Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultFromFactory() {
    const vaultToken = this.tokenManager.getKnownToken(this.factory.vault)
    const assetToken = this.tokenManager.getKnownToken(this.factory.asset)
    if (!vaultToken)
      throw new Error(`OriV2Ext: unknown vault token ${this.factory.vault}`)
    if (!assetToken)
      throw new Error(`OriV2Ext: unknown asset token ${this.factory.asset}`)

    const newVaultState = await this.queryVaultDataOnChain(this.factory.vault)

    this.vaultState = {
      vault: vaultToken.toRToken,
      asset: assetToken.toRToken,
      ...newVaultState,
    }
  }

  /**
   * Warning: this function is dependent on time called
   * Mimics the OrigamiInfraredVaultManager.totalAssets
   */
  private getTotalAssets(vaultTracker: OrigamiV2VaultState) {
    const secsSinceLastCheckpoint =
      Math.round(Date.now() / 1000) - vaultTracker.lastVestingCheckpoint

    const vested =
      secsSinceLastCheckpoint >= VESTING_DURATION
        ? vaultTracker.vestingReserves
        : (vaultTracker.vestingReserves * BigInt(secsSinceLastCheckpoint)) /
          BigInt(VESTING_DURATION)

    const unvested = vaultTracker.vestingReserves - vested

    const totalUnvested = unvested + vaultTracker.futureVestingReserves
    return vaultTracker.stakedAssets - totalUnvested
  }

  private async queryVaultDataOnChain(vault: Address, manager?: Address) {
    if (!manager) {
      manager = await this.client.readContract({
        address: vault,
        abi: OrigamiV2VaultAbi,
        functionName: 'manager',
      })
    }

    const [
      totalSupply,
      withdrawalFeeBps,
      vestingReserves,
      futureVestingReserves,
      lastVestingCheckpoint,
      stakedAssets,
      blockNumber,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: vault,
          abi: OrigamiV2VaultAbi,
          functionName: 'totalSupply',
        },
        {
          address: manager,
          abi: OrigamiV2VaultAbi,
          functionName: 'withdrawalFeeBps',
        },
        {
          address: manager,
          abi: OrigamiV2ManagerAbi,
          functionName: 'vestingReserves',
        },
        {
          address: manager,
          abi: OrigamiV2ManagerAbi,
          functionName: 'futureVestingReserves',
        },
        {
          address: manager,
          abi: OrigamiV2ManagerAbi,
          functionName: 'lastVestingCheckpoint',
        },
        {
          address: manager,
          abi: OrigamiV2ManagerAbi,
          functionName: 'stakedAssets',
        },
        getBlockNumberCall(this.client),
      ],
    })
    return {
      totalSupply,
      // Format fees properly
      withdrawalFee: Number(withdrawalFeeBps) / FEE_DENOMINATION,
      manager,
      latestBlock: Number(blockNumber),
      vestingReserves,
      futureVestingReserves,
      lastVestingCheckpoint,
      stakedAssets,
    }
  }

  private getPoolCode(vault: OrigamiV2VaultState): OrigamiV2PoolCode {
    return new OrigamiV2PoolCode(
      new OrigamiV2RPool({
        address: vault.vault.address,
        token0: vault.asset,
        token1: vault.vault,
        reserve0: this.getTotalAssets(vault),
        reserve1: vault.totalSupply,
        withdrawFee: vault.withdrawalFee,
        swapGasCostBuy: routeGasEstimates.ORIGAMI_V2_DEPOSIT,
        swapGasCostSell: routeGasEstimates.ORIGAMI_V2_REDEEM,
        supportedDirection: ERC4626SupportedDirection.BOTH,
      }),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: OrigamiV2PoolCode[]
    fetching: Promise<OrigamiV2PoolCode | undefined>[]
  } {
    if (!this.vaultState) {
      return {
        prefetched: [],
        fetching: [],
      }
    }
    if (
      containsToken(tokens0, this.vaultState.asset) &&
      containsToken(tokens1, this.vaultState.vault)
    ) {
      return {
        prefetched: [this.getPoolCode(this.vaultState)],
        fetching: [],
      }
    }

    if (
      containsToken(tokens1, this.vaultState.asset) &&
      containsToken(tokens0, this.vaultState.vault)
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

  getCurrentPoolCodes(): OrigamiV2PoolCode[] {
    return this.vaultState ? [this.getPoolCode(this.vaultState)] : []
  }

  isStarted(): boolean {
    return this.vaultState !== undefined
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.vaultState ? 1 : 0)
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = this.vaultState
      ? {
          [`totalSupply:${this.vaultState.totalSupply > 0n ? 'active' : 'empty'}_withdrawalFee:${this.vaultState.withdrawalFee > 0 ? 'yes' : 'no'}`]: 1,
        }
      : {}

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.vaultState ? 1 : 0,
      poolsByStatus,
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
