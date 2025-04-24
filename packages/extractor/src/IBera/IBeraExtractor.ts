import {
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  IBeraPoolCode,
  Native,
  type Token,
  containsToken,
} from '@oogabooga/graph'
import { IBeraRPool, type RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import type { EventType, LogFilter2, TokenManager } from 'src'
import invariant from 'tiny-invariant'
import {
  type ContractEventArgs,
  type Log,
  type PublicClient,
  decodeEventLog,
  isAddressEqual,
} from 'viem'
import { IBeraAbi } from './IBeraAbi'
import { IBeraEvents } from './IBeraEvents'
import { IBeraFeeReceivorAbi } from './IBeraFeeReceivorAbi'

export type FactoryIBera = {
  IBERA: Address
  receivor: Address
  updateInterval: number
}

export type IBeraPoolState = {
  latestSnapshotBlock: number
  poolCode: IBeraPoolCode
}

const isIBeraSweepEvent = (
  log: Log,
  factory: FactoryIBera,
  args:
    | ContractEventArgs<typeof IBeraAbi, 'Sweep'>
    | ContractEventArgs<typeof IBeraFeeReceivorAbi, 'Sweep'>,
): args is ContractEventArgs<typeof IBeraAbi, 'Sweep'> => {
  return isAddressEqual(log.address, factory.IBERA)
}

export class IBeraExtractor {
  readonly logPrefix = 'IBera:'
  readonly client: PublicClient
  readonly factory: FactoryIBera
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  iberaRToken?: RToken

  // Key is the pool address
  pool: IBeraPoolState | null = null
  started = false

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

    if (!this.pool) {
      // since there is only one pool to track, there is no need to do this. It will be done during the start method
      return 'eventKnown'
    }

    if (log.removed) {
      this.updateIBeraState()
      return 'eventRemoved'
    }

    let eventType: EventType
    if (log.blockNumber <= this.pool.latestSnapshotBlock) {
      return 'eventIgnore'
    }

    switch (eventName) {
      case 'Mint': {
        if (!isAddressEqual(log.address, this.factory.IBERA)) {
          eventType = 'eventIgnore'
          break
        }
        this.pool.poolCode.pool.handleMint(args)
        eventType = 'eventKnown'
        break
      }
      case 'Burn': {
        if (!isAddressEqual(log.address, this.factory.IBERA)) {
          eventType = 'eventIgnore'
          break
        }
        this.pool.poolCode.pool.handleBurn(args)
        eventType = 'eventKnown'
        break
      }
      case 'Sweep': {
        if (
          !isAddressEqual(log.address, this.factory.IBERA) &&
          !isAddressEqual(log.address, this.factory.receivor)
        ) {
          eventType = 'eventIgnore'
          break
        }
        if (isIBeraSweepEvent(log, this.factory, args)) {
          this.pool.poolCode.pool.handleIBERASweep(args)
        } else {
          this.pool.poolCode.pool.handleReceivorSweep(args)
        }
        eventType = 'eventKnown'
        break
      }
      case 'SetFeeShareholders': {
        if (!isAddressEqual(log.address, this.factory.IBERA)) {
          eventType = 'eventIgnore'
          break
        }
        this.pool.poolCode.pool.handleSetFeeShareHolders(args)
        eventType = 'eventKnown'
        break
      }
      case 'Collect': {
        if (!isAddressEqual(log.address, this.factory.receivor)) {
          eventType = 'eventIgnore'
          break
        }
        this.pool.poolCode.pool.handleCollect(args)
        eventType = 'eventKnown'
        break
      }
      default: {
        eventType = 'eventUnknown'
        break
      }
    }

    return eventType
  }

  async updateIBeraState() {
    const [err, data] = await this.fetchIBeraState()
    if (err) {
      throw err
    }

    this.pool = data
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

    this.checkReceivorBalance()

    this.started = true

    logger.info(
      `${this.logPrefix} is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) `,
    )
  }

  private async checkReceivorBalance() {
    // Only start after interval
    await Bun.sleep(this.factory.updateInterval)

    while (true) {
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
        if (this.pool) {
          this.pool.latestSnapshotBlock = Number(blockNumber)
          this.pool.poolCode.pool.updateReceivorBalance(feeReceivorBalance)
        }
        logger.info(`${this.logPrefix}: Updated receivor balance`)
      } else {
        logger.error(
          `${this.logPrefix}: Failed to update receivor balance ${errBalance}`,
        )
      }

      await Bun.sleep(this.factory.updateInterval)
    }
  }

  public async fetchIBeraState(): SafePromise<IBeraPoolState> {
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

    invariant(this.client.chain !== undefined, 'Unsupported chain id')
    return safeResult({
      latestSnapshotBlock: Number(blockNumber),
      poolCode: new IBeraPoolCode(
        new IBeraRPool(
          this.factory.IBERA,
          Native.onChain(this.client.chain.id),
          this.iberaRToken,
          deposits,
          totalSupply,
          feeReceivorBalance,
          shareholderFees,
          feeShareholders,
        ),
      ),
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
    if (!this.pool) {
      return []
    }
    return [this.pool.poolCode]
  }

  isStarted(): boolean {
    return this.started
  }
}
