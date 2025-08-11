import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

export type FactoryHyperBeat = {
  depositVault: Address
  redemptionVault: Address
  hbUSDT: Address
  mToken: Address
  mTokenDataFeed: Address
  priceUpdateInterval: number
}

export type HyperBeatPoolState = {
  token0: RToken
  token1: RToken
  dataFeed: Address
  fee: number
  stable: boolean
  decimals: number
  price: bigint
  supportsRedeem: boolean
}
