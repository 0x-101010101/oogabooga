import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
export type FactoryBluebery = {
  router: Address
  sharesToken: Address
  depositAssets: Address[]
  priceUpdateInterval: number
}

export type BlueberryPoolState = {
  token0: RToken
  token1: RToken
  rate: number
  isRedeemPool: boolean
}
