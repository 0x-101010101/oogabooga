import { ChainId, type ChainLiquidityProviders } from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address, Hex } from 'viem'

export const BrownFiV2SupportedChainIds = [ChainId.BERACHAIN] as const

export type BrownFiV2SupportedChainIds =
  (typeof BrownFiV2SupportedChainIds)[number]

export type BrownFiV2PoolState = {
  address: Address
  token0: RToken
  token1: RToken
  reserve0: bigint
  reserve1: bigint
  kappa: bigint
  lambda: bigint
  fee: number
  price0: bigint
  price1: bigint
  priceFeedId0: Hex
  priceFeedId1: Hex
  updateFeeData: Hex
}

export interface BrownFiV2Factory {
  address: Address
  router: Address
  provider: ChainLiquidityProviders<BrownFiV2SupportedChainIds>
  pythBaseEndpoint: string
  pythRetryInterval: number
  // specific to hyperevm which uses a custom formula to calculate the price
  priceUpdateInterval: number
  updatePriceFromApi: boolean
  brownFiV2BaseEndpoint: string
}
