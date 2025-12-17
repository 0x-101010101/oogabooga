import {
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  containsToken,
  IBeraPoolCode,
  Native,
  type Token,
} from '@oogabooga/graph'
import { IBeraRPool, type RToken } from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import { berachain } from 'viem/chains'
import type {
  EventsPendingPatch,
  EventType,
  LogFilter2,
  TokenManager,
} from '../'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { IBeraAbi } from './IBeraAbi'
import { IBeraEvents } from './IBeraEvents'
import { IBeraFeeReceivorAbi } from './IBeraFeeReceivorAbi'
import {
  type EventTypes,
  type FactoryIBera,
  type IBeraPoolTracker,
  PoolStatus,
  type ValidAddingOrUpdatingIBeraPoolTracker,
} from './types'

export class IBeraExtractor {
  readonly logPrefix = 'IBera:'
  readonly client: PublicClient
  readonly factory: FactoryIBera
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  iberaRToken?: RToken

  // Key is the pool address
  poolTracker: IBeraPoolTracker | null = null

  deferredEvents: Map<bigint, EventsPendingPatch> = new Map()
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('IBeraExtractor')

  constructor(
    client: PublicClient,
    factory: FactoryIBera,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter(IBeraEvents, (logs) => {
      if (!logs) {
        logger.warning(
          `${this.logPrefix} Log collecting failed. Pools refetching`,
        )
        return this.updateIBeraState()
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
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: IBeraEvents,
      data: log.data,
      topics: log.topics,
    })

    if (!this.poolTracker || this.poolTracker.status === PoolStatus.Invalid) {
      return 'eventIgnore'
    }

    if (log.removed) {
      this.updateIBeraState()
      return 'eventRemoved'
    }

    let eventType: EventType

    switch (eventName) {
      case 'Mint': {
        eventType = this.handleMint(this.poolTracker, log, args)
        break
      }
      case 'Burn': {
        eventType = this.handleBurn(this.poolTracker, log, args)
        break
      }
      case 'Sweep': {
        eventType = this.handleSweep(this.poolTracker, log, args)
        break
      }
      case 'SetFeeShareholders': {
        eventType = this.handleSetFeeShareHolders(this.poolTracker, log, args)
        break
      }
      case 'Collect': {
        eventType = this.handleCollect(this.poolTracker, log)
        break
      }
      default: {
        eventType = 'eventUnknown'
        break
      }
    }

    return eventType
  }

  private async updateIBeraState() {
    if (this.poolTracker?.status === PoolStatus.Adding) return

    this.poolTracker = {
      status: PoolStatus.Adding,
    }

    const [err, data] = await this.fetchIBeraState()
    if (err) {
      this.poolTracker = {
        status: PoolStatus.Invalid,
      }
      throw err
    }
    this.poolTracker = {
      status: PoolStatus.Valid,
      poolCode: data.poolCode,
      latestBlockUpdate: data.latestBlockUpdate,
    }

    this.applyPendingPatches()
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const token = await this.tokenManager.findToken(this.factory.IBERA)
    if (!token) {
      logger.error(`${this.logPrefix} Could not find IBERA token`)
      return
    }

    this.iberaRToken = token.toRToken

    await this.updateIBeraState()

    this.syncReceivorBalance()

    this.started = true

    logger.info(
      `${this.logPrefix} is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) `,
    )
  }

  private async syncReceivorBalance() {
    if (!this.poolTracker || this.poolTracker.status !== PoolStatus.Valid)
      return

    await Bun.sleep(this.factory.updateInterval)

    while (true) {
      // we do not set the pool status as Invalid, we let it run, otherwise one fail balance update will invalidate the pool completely
      this.poolTracker.status = PoolStatus.Updating
      const [errBlock, blockNumber] = await safeReliableTry(async () =>
        this.client.getBlockNumber(),
      )

      if (errBlock) {
        logger.error(
          `${this.logPrefix}: Failed to fetch block number`,
          errBlock,
        )
        return safeError(errBlock)
      }

      const [errBalance, feeReceivorBalance] = await safeReliableTry(() =>
        this.client.getBalance({
          address: this.factory.receivor,
          blockNumber,
        }),
      )

      if (!errBalance) {
        this.poolTracker.poolCode.pool.updateReceivorBalance(feeReceivorBalance)
        this.poolTracker.latestBlockUpdate = blockNumber
        this.applyPendingPatches()
        this.poolTracker.status = PoolStatus.Valid
        logger.info(`${this.logPrefix}: Updated receivor balance`)
      } else {
        logger.error(
          `${this.logPrefix}: Failed to update receivor balance ${errBalance}`,
        )
      }

      await Bun.sleep(this.factory.updateInterval)
    }
  }

  private async fetchIBeraState(): SafePromise<{
    poolCode: IBeraPoolCode
    latestBlockUpdate: bigint
  }> {
    invariant(this.iberaRToken, 'IBERA token could not be found')
    // Get current block number
    const [errBlock, blockNumber] = await safeReliableTry(async () =>
      this.client.getBlockNumber(),
    )

    if (errBlock) {
      logger.error(`${this.logPrefix}: Failed to fetch block number`, errBlock)
      return safeError(errBlock)
    }

    const [err, stateData] = await safeReliableTry(() =>
      this.client.multicall({
        allowFailure: false,
        blockNumber,
        contracts: [
          {
            address: this.factory.IBERA,
            abi: IBeraAbi,
            functionName: 'deposits',
          },
          {
            address: this.factory.IBERA,
            abi: IBeraAbi,
            functionName: 'totalSupply',
          },
          {
            address: this.factory.IBERA,
            abi: IBeraAbi,
            functionName: 'feeDivisorShareholders',
          },
          {
            address: this.factory.receivor,
            abi: IBeraFeeReceivorAbi,
            functionName: 'shareholderFees',
          },
        ],
      }),
    )

    if (err) {
      logger.error(`${this.logPrefix}: Failed to fetch contract state`, err)
      return safeError(err)
    }

    const [errBalance, feeReceivorBalance] = await safeReliableTry(() =>
      this.client.getBalance({
        address: this.factory.receivor,
        blockNumber,
      }),
    )

    if (errBalance) {
      logger.error(
        `${this.logPrefix}: Failed to fetch FeeReceiver balance`,
        errBalance,
      )
      return safeError(errBalance)
    }

    const [deposits, totalSupply, feeShareholders, shareholderFees] = stateData

    invariant(this.client.chain?.id === berachain.id, 'Unsupported chain id')

    return safeResult({
      poolCode: new IBeraPoolCode(
        new IBeraRPool({
          address: this.factory.IBERA,
          token0: Native.onChain(berachain.id),
          token1: this.iberaRToken,
          deposits,
          totalSupply,
          feeReceivorBalance,
          shareholderFees,
          feeShareholders,
        }),
      ),
      latestBlockUpdate: blockNumber,
    })
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: IBeraPoolCode[]
    fetching: Promise<IBeraPoolCode>[]
  } {
    const prefetched = this.getCurrentPoolCodes().filter((poolCode) => {
      const tokens0hasToken0 = containsToken(tokens0, poolCode.pool.token0)
      const tokens1HasToken1 = containsToken(tokens1, poolCode.pool.token1)
      if (tokens0hasToken0 && tokens1HasToken1) return true

      const tokens0hasToken1 = containsToken(tokens0, poolCode.pool.token1)
      const tokens1HasToken0 = containsToken(tokens1, poolCode.pool.token0)
      return tokens0hasToken1 && tokens1HasToken0
    })

    return {
      prefetched,
      // Not going to fetch on-demand
      fetching: [],
    }
  }

  getCurrentPoolCodes(): IBeraPoolCode[] {
    if (!this.poolTracker || this.poolTracker.status !== PoolStatus.Valid) {
      return []
    }
    return [this.poolTracker.poolCode]
  }

  isStarted(): boolean {
    return this.started
  }

  private handleDeferredEvent(
    blockNumber: bigint,
    update: Partial<EventsPendingPatch>,
  ) {
    let pendingPatch = this.deferredEvents.get(blockNumber)

    if (!pendingPatch) {
      pendingPatch = {
        latestBlockUpdate: blockNumber,
        ...update,
      }
    } else {
      if (update.feeReceivorBalance !== undefined) {
        logger.info('IBeraExt: Updating feeReceivorBalance', {
          pendingPatch,
          update,
        })
      }
      // Merge the updates
      pendingPatch = {
        ...pendingPatch,
        ...update,
        deposits: (pendingPatch.deposits || 0n) + (update.deposits || 0n),
        totalSupply:
          (pendingPatch.totalSupply || 0n) + (update.totalSupply || 0n),
        feeReceivorBalance:
          (pendingPatch.feeReceivorBalance || 0n) +
          (update.feeReceivorBalance || 0n),
        shareholderFees:
          (pendingPatch.shareholderFees || 0n) + (update.shareholderFees || 0n),
      }
    }

    this.deferredEvents.set(blockNumber, pendingPatch)
  }

  private handleMint(
    poolTracker: ValidAddingOrUpdatingIBeraPoolTracker,
    log: Log,
    args: EventTypes<typeof IBeraAbi>['Mint']['args'],
  ): EventType {
    if (!isAddressEqual(log.address, this.factory.IBERA)) {
      return 'eventIgnore'
    }

    if (
      poolTracker.status === PoolStatus.Updating ||
      poolTracker.status === PoolStatus.Adding
    ) {
      this.handleDeferredEvent(log.blockNumber!, {
        deposits: args.amount,
        totalSupply: args.shares,
      })
    } else {
      poolTracker.poolCode.pool.deposits += args.amount
      poolTracker.poolCode.pool.totalSupply += args.shares
    }

    return 'eventKnown'
  }

  private handleBurn(
    poolTracker: ValidAddingOrUpdatingIBeraPoolTracker,
    log: Log,
    args: EventTypes<typeof IBeraAbi>['Burn']['args'],
  ) {
    if (!isAddressEqual(log.address, this.factory.IBERA)) {
      return 'eventIgnore'
    }

    if (
      poolTracker.status === PoolStatus.Updating ||
      poolTracker.status === PoolStatus.Adding
    ) {
      this.handleDeferredEvent(log.blockNumber!, {
        deposits: -args.amount,
        totalSupply: -args.shares,
      })
    } else {
      poolTracker.poolCode.pool.deposits -= args.amount
      poolTracker.poolCode.pool.totalSupply -= args.shares
    }

    return 'eventKnown'
  }

  private handleSweep(
    poolTracker: ValidAddingOrUpdatingIBeraPoolTracker,
    log: Log,
    args:
      | EventTypes<typeof IBeraAbi>['Sweep']['args']
      | EventTypes<typeof IBeraFeeReceivorAbi>['Sweep']['args'],
  ) {
    if (
      !isAddressEqual(log.address, this.factory.IBERA) &&
      !isAddressEqual(log.address, this.factory.receivor)
    ) {
      return 'eventIgnore'
    }

    if (
      poolTracker.status === PoolStatus.Updating ||
      poolTracker.status === PoolStatus.Adding
    ) {
      if (isAddressEqual(log.address, this.factory.IBERA)) {
        this.handleDeferredEvent(log.blockNumber!, {
          deposits: args.amount,
        })
      } else {
        const feeReceivorArgs = args as EventTypes<
          typeof IBeraFeeReceivorAbi
        >['Sweep']['args']
        this.handleDeferredEvent(log.blockNumber!, {
          feeReceivorBalance:
            poolTracker.status === PoolStatus.Updating
              ? feeReceivorArgs.fees +
                poolTracker.poolCode.pool.shareholderFees -
                poolTracker.poolCode.pool.feeReceivorBalance
              : 0n,
          shareholderFees: feeReceivorArgs.fees,
        })
      }
    } else {
      if (isAddressEqual(log.address, this.factory.IBERA)) {
        poolTracker.poolCode.pool.deposits += args.amount
      } else {
        const feeReceivorArgs = args as EventTypes<
          typeof IBeraFeeReceivorAbi
        >['Sweep']['args']
        poolTracker.poolCode.pool.feeReceivorBalance =
          feeReceivorArgs.fees + poolTracker.poolCode.pool.shareholderFees
        poolTracker.poolCode.pool.shareholderFees += feeReceivorArgs.fees
      }
    }

    return 'eventKnown'
  }

  private handleSetFeeShareHolders(
    poolTracker: ValidAddingOrUpdatingIBeraPoolTracker,
    log: Log,
    args: EventTypes<typeof IBeraAbi>['SetFeeShareholders']['args'],
  ) {
    if (!isAddressEqual(log.address, this.factory.IBERA)) {
      return 'eventIgnore'
    }

    if (
      poolTracker.status === PoolStatus.Updating ||
      poolTracker.status === PoolStatus.Adding
    ) {
      this.handleDeferredEvent(log.blockNumber!, {
        feeShareholders: args.to,
      })
    } else {
      poolTracker.poolCode.pool.feeShareholders = Number(args.to)
    }

    return 'eventKnown'
  }

  private handleCollect(
    poolTracker: ValidAddingOrUpdatingIBeraPoolTracker,
    log: Log,
  ) {
    if (!isAddressEqual(log.address, this.factory.receivor)) {
      return 'eventIgnore'
    }

    if (
      poolTracker.status === PoolStatus.Updating ||
      poolTracker.status === PoolStatus.Adding
    ) {
      this.handleDeferredEvent(log.blockNumber!, {
        shareholderFees:
          poolTracker.status === PoolStatus.Updating
            ? -poolTracker.poolCode.pool.shareholderFees
            : 0n,
        feeReceivorBalance:
          poolTracker.status === PoolStatus.Updating
            ? -poolTracker.poolCode.pool.shareholderFees
            : 0n,
      })
    } else {
      safeReliableTry(() =>
        this.client.getBalance({
          address: this.factory.receivor,
        }),
      ).then(([errBalance, feeReceivorBalance]) => {
        if (errBalance) {
          logger.error(
            `${this.logPrefix} Collect event on demand balance fetch failed`,
            errBalance,
          )
          return
        }

        poolTracker.poolCode.pool.shareholderFees = 0n
        poolTracker.poolCode.pool.feeReceivorBalance = feeReceivorBalance
      })
    }

    return 'eventKnown'
  }

  private applyPendingPatches() {
    if (!this.poolTracker || this.poolTracker.status !== PoolStatus.Valid) {
      return
    }

    // Sort the entries by block number
    const sortedEntries = Array.from(this.deferredEvents.entries()).sort(
      ([blockA], [blockB]) => Number(blockA - blockB),
    )

    for (const [blockNumber, patch] of sortedEntries) {
      if (blockNumber <= this.poolTracker.latestBlockUpdate) {
        // Skip patches that are older than or equal to our current state
        continue
      }

      // Apply the patch
      if (patch.deposits !== undefined) {
        this.poolTracker.poolCode.pool.deposits += patch.deposits
      }

      if (patch.totalSupply !== undefined) {
        this.poolTracker.poolCode.pool.totalSupply += patch.totalSupply
      }

      if (patch.feeReceivorBalance !== undefined) {
        logger.info('IBeraExt: Patching feeReceivorBalance', {
          before: this.poolTracker.poolCode.pool.feeReceivorBalance,
          after:
            this.poolTracker.poolCode.pool.feeReceivorBalance +
            patch.feeReceivorBalance,
        })

        this.poolTracker.poolCode.pool.feeReceivorBalance +=
          patch.feeReceivorBalance
      }

      if (patch.shareholderFees !== undefined) {
        this.poolTracker.poolCode.pool.shareholderFees += patch.shareholderFees
      }

      if (patch.feeShareholders !== undefined) {
        this.poolTracker.poolCode.pool.feeShareholders = Number(
          patch.feeShareholders,
        )
      }

      // Update the latest block
      this.poolTracker.latestBlockUpdate = blockNumber
    }

    // Clear the deferred events
    this.deferredEvents.clear()
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(
      this.poolTracker?.status === PoolStatus.Valid ? 1 : 0,
      {
        deferredEventsCount: this.deferredEvents.size,
      },
    )
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus =
      this.poolTracker?.status === PoolStatus.Valid
        ? {
            [`deposits:${this.poolTracker.poolCode.pool.deposits > 0n ? 'active' : 'empty'}_totalSupply:${this.poolTracker.poolCode.pool.totalSupply > 0n ? 'active' : 'empty'}`]: 1,
          }
        : {}

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolTracker?.status === PoolStatus.Valid ? 1 : 0,
      poolsByStatus,
      {
        deferredEventsCount: this.deferredEvents.size,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
