import type { ChainLiquidityProviders } from '@oogabooga/graph'
import type { ValantisV2ChainId } from '@oogabooga/graph/config'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'viem'

export type FactoryValantis = {
  liquidityProvider: ChainLiquidityProviders<ValantisV2ChainId>
  soverignPool: Address
  withdrawalModule: Address
  feeModule: Address
  stexAmm: Address
  validatorManager: Address
  stakingAccountant: Address
  vaultAsset: Address
}

export type ValantisPoolState = {
  address: Address
  token0: RToken
  token1: RToken
  reserve0: bigint
  reserve1: bigint
  amountToken1LendingPool: bigint
  minThresholdToken1: bigint
  maxThresholdToken1: bigint
  feeStepsBitwise: readonly number[]
  totalStaked: bigint
  totalClaimed: bigint
  totalSlashing: bigint
  totalRewards: bigint
  totalSupply: bigint
  singleSidedFee: boolean
}
