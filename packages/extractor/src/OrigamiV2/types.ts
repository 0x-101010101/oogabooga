import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

export type FactoryOrigamiV2 = {
  vault: Address
  asset: Address
}

export type OrigamiV2VaultState = {
  vault: RToken
  asset: RToken
  // Deposit / Withdrawal
  totalSupply: bigint
  // FeeBpsSet
  withdrawalFee: number
  // ManagerSet
  manager: Address
  latestBlock: number
  // Reserve related data
  vestingReserves: bigint
  futureVestingReserves: bigint
  lastVestingCheckpoint: number
  stakedAssets: bigint
}
