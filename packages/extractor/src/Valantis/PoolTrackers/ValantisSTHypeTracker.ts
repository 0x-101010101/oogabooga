import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ValantisPoolCode } from '@oogabooga/graph'
import {
  ValantisPoolType,
  type ValantisSTHypeState,
} from '@oogabooga/graph/tines'
import type { PublicClient } from 'viem'
import { decodeEventLog, type Log } from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../../'
import {
  valantisStepWiseFeeModuleAbi,
  valantisWithdrawalModuleAbi,
} from '../abi'
import { valantisSoverignPoolAbi } from '../abi/soverign-pool.abi'
import type { FactoryValantisSTHype, IValantisPoolTracker } from '../types'
import {
  ValantisEventsAbi,
  ValantisSoverignPoolEventsAbi,
} from '../ValantisEvents'

export class ValantisSTHypeTracker
  implements IValantisPoolTracker<ValantisSTHypeState>
{
  public readonly pools: AddressMap<ValantisSTHypeState> = new AddressMap()

  constructor(
    public readonly client: PublicClient,
    public readonly logFilter: LogFilter2,
    public readonly factory: FactoryValantisSTHype,
    public readonly tokenManager: TokenManager,
  ) {
    this.logFilter.addFilter(ValantisEventsAbi, (logs) => {
      if (!logs) {
        this.addVaultFromFactory()
        return
      }
      const eventsTally: Record<EventType, number> = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      }
      for (const log of logs) {
        eventsTally[this.processLog(log)]++
      }

      const last = logs.at(-1)
      logger.info(
        `Valantis Extractor: Block ${last?.blockNumber ?? '<undef>'} ${logs.length} logs (${Object.entries(
          eventsTally,
        )
          .filter(([, n]) => n > 0)
          .map(([k, n]) => `${n} ${k.replace('event', '').toLowerCase()}`)
          .join(', ')})`,
      )
    })
  }

  async start() {
    await this.addVaultFromFactory()
    logger.info(`ValantisSTHypeTracker is started and ready`)
  }

  processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning(`Valantis KHype: Log blockNumber is null`, { log })
      return 'eventIgnore'
    }

    const pool = this.pools.get(log.address)
    if (!pool) return 'eventUnknown'

    if (log.removed) {
      this.addVaultFromFactory()
      return 'eventRemoved'
    }

    if (
      log.address.toLowerCase() !== this.factory.sovereignPool.toLowerCase()
    ) {
      return 'eventUnknown'
    }

    const { args, eventName } = decodeEventLog({
      abi: ValantisSoverignPoolEventsAbi,
      data: log.data,
      topics: log.topics,
    })
    if (eventName === 'Swap') {
      const reservesBefore = { r0: pool.reserve0, r1: pool.reserve1 }

      if (args.isZeroToOne) {
        pool.reserve0 += args.amountIn
        pool.reserve1 -= args.amountOut
      } else {
        pool.reserve0 -= args.amountOut
        pool.reserve1 += args.amountIn
      }

      if (pool.reserve0 < 0n || pool.reserve1 < 0n) {
        logger.error(
          `Valantis KHype error, pool: ${pool.address} log Addr: ${log.address} reservesBefore: ${reservesBefore} reservesAfter: ${{ r0: pool.reserve0, r1: pool.reserve1 }}`,
        )
        this.fetchReservesOnChain(pool)
        return 'eventKnown'
      }

      this.pools.set(pool.address, pool)
      return 'eventKnown'
    }
    return 'eventUnknown'
  }

  private async addVaultFromFactory() {
    const [
      tokens,
      reserves,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      feeStepsBitwise,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: this.factory.sovereignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getTokens',
        },
        {
          address: this.factory.sovereignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'getReserves',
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
        {
          address: this.factory.feeModule,
          abi: valantisStepWiseFeeModuleAbi,
          functionName: 'getToken0FeeInBips',
        },
      ],
    })

    const [reserve0, reserve1] = reserves
    const [t0a, t1a] = tokens
    const t0 = this.tokenManager.getKnownToken(t0a)
    const t1 = this.tokenManager.getKnownToken(t1a)
    if (!t0 || !t1) throw new Error('Unknown token')

    const state: ValantisSTHypeState = {
      valantisPoolType: ValantisPoolType.stHype,
      address: this.factory.sovereignPool,
      token0: t0.toRToken,
      token1: t1.toRToken,
      reserve0,
      reserve1,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      feeStepsBitwise,
    }

    this.pools.set(this.factory.sovereignPool, state)
  }

  private async fetchReservesOnChain(pool: ValantisSTHypeState) {
    const [reserve0, reserve1] = await this.client.readContract({
      address: this.factory.sovereignPool,
      abi: valantisSoverignPoolAbi,
      functionName: 'getReserves',
    })
    pool.reserve0 = reserve0
    pool.reserve1 = reserve1
    this.pools.set(pool.address, pool)
  }

  getPoolsState(): ValantisSTHypeState[] {
    return this.pools.values().toArray()
  }

  getCurrentPoolCodes(): ValantisPoolCode[] {
    return this.pools
      .values()
      .map((pool) => this.getPoolCode(pool))
      .toArray()
  }

  private getPoolCode(pool: ValantisSTHypeState): ValantisPoolCode {
    return ValantisPoolCode.from(pool)
  }
}
