import { Address } from 'viem'

export interface Token {
  chainId: number
  decimals: number
  symbol: string
  name: string
  id: string
  isNative: boolean
  isToken: boolean
  tokenURI: string
  address: Address
}
export interface Route {
  poolAddress: string
  poolType: string
  poolName: string
  poolFee: number
  tokenFrom: number
  tokenTo: number
  share: number
  assumedAmountIn: string
  assumedAmountOut: string
}

export type PriceData = {
  balance: string | undefined
  usdBalance: number | undefined
}

export type Stats = {
  totalVolume: number
  integrations: number
  uniqueUsers: number
}

export type GetTokenPricesResult = {
  [address: Address]: number
}
