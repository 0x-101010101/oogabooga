import type { Address } from 'viem'
import type { RToken } from '../types'
import type {
  ValantisKHypeRPool,
  ValantisSTHypeRPool,
} from './ValantisRPoolTypes'

export enum ValantisPoolType {
  kHype = 0,
  stHype = 1,
}

export interface BaseValantisPoolState {
  valantisPoolType: ValantisPoolType
  address: Address
  token0: RToken
  token1: RToken
  reserve0: bigint
  reserve1: bigint
  amountToken1LendingPool: bigint
  minThresholdToken1: bigint
  maxThresholdToken1: bigint
  feeStepsBitwise: readonly number[]
}

export interface ValantisKHypeState extends BaseValantisPoolState {
  valantisPoolType: ValantisPoolType.kHype
  totalStaked: bigint
  totalClaimed: bigint
  totalSlashing: bigint
  totalRewards: bigint
  totalSupply: bigint
  isRebaseTokenPool: boolean
}

export interface ValantisSTHypeState extends BaseValantisPoolState {
  valantisPoolType: ValantisPoolType.stHype
}

export type ValantisRPoolType = ValantisKHypeRPool | ValantisSTHypeRPool
