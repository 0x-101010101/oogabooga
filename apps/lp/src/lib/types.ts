import type { Address } from 'viem'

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

export type Stats = {
  totalVolume: number
  integrations: number
  uniqueUsers: number
}

export type GetTokenPricesResult = {
  [address: Address]: number
}
