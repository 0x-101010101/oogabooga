import { AddressMap, loopInterval } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ValantisPoolCode } from '@oogabooga/graph'
import {
  type ValantisKHypeState,
  ValantisPoolType,
} from '@oogabooga/graph/tines'
import type { PublicClient } from 'viem'
import { erc20Abi, type Log } from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../../'
import { stakingManagerAbi, validatorManagerAbi } from '../../Khype/abi'
import {
  valantisStepWiseFeeModuleAbi,
  valantisWithdrawalModuleAbi,
} from '../abi'
import { valantisSoverignPoolAbi } from '../abi/soverign-pool.abi'
import type { FactoryValantisKHype, IValantisPoolTracker } from '../types'
import { ValantisEventsAbi } from '../ValantisEvents'

export class ValantisKHypeTracker
  implements IValantisPoolTracker<ValantisKHypeState>
{
  public readonly pools: AddressMap<ValantisKHypeState> = new AddressMap()

  constructor(
    public readonly client: PublicClient,
    public readonly logFilter: LogFilter2,
    public readonly factory: FactoryValantisKHype,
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

    loopInterval(async () => {
      const kHype = this.factory.sovereignPool
      const pool = this.pools.get(kHype)
      if (!pool) return

      const [totalSupply, feeStepsBitwise] = await this.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: this.factory.vaultAsset,
            abi: erc20Abi,
            functionName: 'totalSupply',
          },
          {
            address: this.factory.feeModule,
            abi: valantisStepWiseFeeModuleAbi,
            functionName: 'getToken0FeeInBips',
          },
        ],
      })

      pool.totalSupply = totalSupply
      pool.feeStepsBitwise = feeStepsBitwise
      this.pools.set(kHype, pool)
      this.updatePoolStateOnChain(pool)
    }, this.factory.supplyUpdateInterval)
  }

  async start() {
    await this.addVaultFromFactory()
    logger.info(`ValantisKHypeTracker is started and ready`)
  }

  processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning(`Valantis KHype: Log blockNumber is null`, { log })
      return 'eventIgnore'
    }

    const poolAddr = this.factory.sovereignPool
    const pool = this.pools.get(poolAddr)
    if (!pool) return 'eventUnknown'

    if (log.removed) {
      this.addVaultFromFactory()
      return 'eventRemoved'
    }
    if (
      log.address === this.factory.sovereignPool ||
      log.address === this.factory.stexAlm ||
      log.address === this.factory.withdrawalModule ||
      log.address === this.factory.validatorManager
    ) {
      logger.info('Valantis KHYpe Extractor firing event')
      this.updatePoolStateOnChain(pool)
      return 'eventKnown'
    }
    return 'eventIgnore'
  }

  private async addVaultFromFactory() {
    const [
      tokens,
      reserves,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      feeStepsBitwise,
      totalStaked,
      totalClaimed,
      totalSlashing,
      totalRewards,
      totalSupply,
      isRebaseTokenPool,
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
        {
          address: this.factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalStaked',
        },
        {
          address: this.factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalClaimed',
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
          address: this.factory.vaultAsset,
          abi: erc20Abi,
          functionName: 'totalSupply',
        },
        {
          address: this.factory.sovereignPool,
          abi: valantisSoverignPoolAbi,
          functionName: 'isRebaseTokenPool',
        },
      ],
    })

    const [reserve0, reserve1] = reserves
    const [t0a, t1a] = tokens
    const t0 = this.tokenManager.getKnownToken(t0a)
    const t1 = this.tokenManager.getKnownToken(t1a)
    if (!t0 || !t1) throw new Error('Unknown token')

    this.pools.set(this.factory.sovereignPool, {
      valantisPoolType: ValantisPoolType.kHype,
      address: this.factory.sovereignPool,
      token0: t0.toRToken,
      token1: t1.toRToken,
      reserve0,
      reserve1,
      amountToken1LendingPool,
      minThresholdToken1,
      maxThresholdToken1,
      feeStepsBitwise,
      totalStaked,
      totalClaimed,
      totalSlashing,
      totalRewards,
      totalSupply,
      isRebaseTokenPool,
    })
  }

  private async updatePoolStateOnChain(pool: ValantisKHypeState) {
    const [
      reserves,
      amountToken1LendingPool,
      feeStepsBitwise,
      totalStaked,
      totalClaimed,
      totalSlashing,
      totalRewards,
      minThresholdToken1,
      maxThresholdToken1,
      totalSupply,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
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
          functionName: 'getToken0FeeInBips',
        },
        {
          address: this.factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalStaked',
        },
        {
          address: this.factory.stakingAccountant,
          abi: stakingManagerAbi,
          functionName: 'totalClaimed',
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
          address: this.factory.vaultAsset,
          abi: erc20Abi,
          functionName: 'totalSupply',
        },
      ],
    })
    pool.reserve0 = reserves[0]
    pool.reserve1 = reserves[1]
    pool.amountToken1LendingPool = amountToken1LendingPool
    pool.feeStepsBitwise = feeStepsBitwise
    pool.totalClaimed = totalClaimed
    pool.totalStaked = totalStaked
    pool.totalSlashing = totalSlashing
    pool.totalRewards = totalRewards
    pool.minThresholdToken1 = minThresholdToken1
    pool.maxThresholdToken1 = maxThresholdToken1
    pool.totalSupply = totalSupply
    this.pools.set(pool.address, pool)
  }

  getPoolsState(): ValantisKHypeState[] {
    return this.pools.values().toArray()
  }

  getCurrentPoolCodes(): ValantisPoolCode[] {
    return this.pools
      .values()
      .map((pool) => this.getPoolCode(pool))
      .toArray()
  }

  private getPoolCode(pool: ValantisKHypeState): ValantisPoolCode {
    return ValantisPoolCode.from(pool)
  }
}
