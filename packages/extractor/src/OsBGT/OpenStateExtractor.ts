import { getBlockNumberCall } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  containsToken,
  OpenStatePoolCode,
  routeGasEstimates,
  type Token,
} from '@oogabooga/graph'
import {
  ERC4626SupportedDirection,
  OpenStateRPool,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type {
  EventType,
  FactoryOpenState,
  LogFilter2,
  OpenStateVaultState,
  TokenManager,
} from '..'
import { MemoryProfiler } from '../MemoryProfiler'
import {
  OrigamiV2ManagerEventsAbi,
  OrigamiV2VaultEventsAbi,
} from '../OrigamiV2/OrigamiV2Events'
import {
  OrigamiV2ManagerAbi,
  OrigamiV2VaultAbi,
} from '../OrigamiV2/OrigamiV2VaultAbi'
import { OsBGTEventsAbi, OsBGTPSMEventsAbi } from './OpenStateEvents'
import { OsBGTPsmAbi } from './OpenStateVaultAbi'

const VESTING_DURATION = 600 // 60s * 10 = 10 min

export class OpenStateExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  private readonly memoryProfiler = new MemoryProfiler('OpenStateExtractor')

  readonly factory: FactoryOpenState

  vaultState?: OpenStateVaultState

  constructor(
    client: PublicClient,
    factory: FactoryOpenState,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    logFilter.addFilter(OsBGTEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'OpenState Extractor: Log collecting failed. Pools refetching',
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
        `OpenState Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('OpenState WeBeraExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (!this.vaultState) {
      logger.warning('OpenState WeBeraExt: Vault state is not initialized', {
        log,
      })
      return 'eventIgnore'
    }
    if (log.removed) {
      // Should be applied to specific vault
      this.updateVault()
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
          logger.warning('OpenState Extractor: Manager updated', args.manager)
          return 'eventKnown'
        }
      }
    }
    if (isAddressEqual(log.address, this.vaultState.manager)) {
      const { eventName } = decodeEventLog({
        abi: OrigamiV2ManagerEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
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

    if (isAddressEqual(log.address, this.factory.psm)) {
      const { args, eventName } = decodeEventLog({
        abi: OsBGTPSMEventsAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'EntryFeeSet': {
          if (args.newEntryFee > 0) {
            logger.warning(
              'OpenState Extractor: Deposit fee has been set, none expected as it is constant',
            )
          }
          this.vaultState.entryFee = args.newEntryFee
          return 'eventKnown'
        }
        case 'ExitFeeSet': {
          this.vaultState.exitFee = args.newExitFee
          return 'eventKnown'
        }
        case 'FeeExemptSet': {
          this.vaultState.isExtractorFeeExempt = args.exempt
          return 'eventKnown'
        }
      }
    }

    return 'eventIgnore'
  }

  private async updateVault() {
    if (!this.vaultState) {
      logger.warning(
        'OpenState Extractor: Cannot update vault as it is not initialized yet',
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
      `OpenStateExtractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultFromFactory() {
    const vaultToken = this.tokenManager.getKnownToken(this.factory.vault)
    const assetToken = this.tokenManager.getKnownToken(this.factory.asset)
    if (!vaultToken)
      throw new Error(
        `OpenState Extractor: unknown vault token ${this.factory.vault}`,
      )
    if (!assetToken)
      throw new Error(
        `OpenState Extractor: unknown asset token ${this.factory.asset}`,
      )

    const newVaultState = await this.queryVaultDataOnChain(this.factory.vault)

    this.vaultState = {
      vault: vaultToken.toRToken,
      asset: assetToken.toRToken,
      osbgt: this.factory.osbgt.toRToken,
      ...newVaultState,
    }
  }

  /**
   * Warning: this function is dependent on time called
   * Mimics the OrigamiInfraredVaultManager.totalAssets
   */
  private getTotalAssets(vaultTracker: OpenStateVaultState) {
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
      totalShares,
      vestingReserves,
      futureVestingReserves,
      lastVestingCheckpoint,
      stakedAssets,
      entryFee,
      exitFee,
      isExtractorFeeExempt,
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
          address: vault,
          abi: OrigamiV2VaultAbi,
          functionName: 'balanceOf',
          args: [this.factory.psm],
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
        {
          address: this.factory.psm,
          abi: OsBGTPsmAbi,
          functionName: 'entryFee',
        },
        {
          address: this.factory.psm,
          abi: OsBGTPsmAbi,
          functionName: 'exitFee',
        },
        {
          address: this.factory.psm,
          abi: OsBGTPsmAbi,
          functionName: 'feeExempt',
          args: [this.factory.extractor],
        },
        getBlockNumberCall(this.client),
      ],
    })
    return {
      totalSupply,
      totalShares,
      // Format fees properly
      manager,
      latestBlock: Number(blockNumber),
      vestingReserves,
      futureVestingReserves,
      lastVestingCheckpoint,
      stakedAssets,
      entryFee,
      exitFee,
      isExtractorFeeExempt,
    }
  }

  private getPoolCode(vault: OpenStateVaultState): OpenStatePoolCode {
    return new OpenStatePoolCode(
      new OpenStateRPool({
        address: this.factory.psm,
        token0: vault.asset,
        token1: vault.osbgt,
        reserve0: this.getTotalAssets(vault),
        reserve1: vault.totalSupply,
        entryFee: Number(vault.entryFee),
        exitFee: Number(vault.exitFee),
        isExtractorFeeExempt: vault.isExtractorFeeExempt ? 1 : 0,
        totalShares: vault.totalShares,
        swapGasCostBuy: routeGasEstimates.OPENSTATE_BUY,
        swapGasCostSell: routeGasEstimates.OPENSTATE_SELL,
        supportedDirection: ERC4626SupportedDirection.BOTH,
      }),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: OpenStatePoolCode[]
    fetching: Promise<OpenStatePoolCode | undefined>[]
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

  getCurrentPoolCodes(): OpenStatePoolCode[] {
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
