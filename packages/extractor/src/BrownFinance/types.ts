import type { LiquidityProviders } from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address, Hex } from 'viem'

export type BrownFiPoolState = {
  address: Address
  token0: RToken
  token1: RToken
  reserve0: bigint
  reserve1: bigint
  kappa: bigint
  fee: number
  baseOraclePrice: bigint
  quoteOraclePrice: bigint
  decimalShift: bigint
  qti: bigint
  basePriceFeedId: Hex
  quotePriceFeedId: Hex
  updateFeeData: string[]
}

export interface BrownFiPoolCacheRecord {
  address: Address
  token0: Address
  token1: Address
  factory: Address
  basePriceFeedId: Hex
  quotePriceFeedId: Hex
}

export interface BrownFiFactory {
  address: Address
  router: Address
  provider: LiquidityProviders
  pythBaseEndpoint: string
  pythRetryInterval: number
}
