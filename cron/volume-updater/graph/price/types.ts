export interface TokenPriceInput {
  address: string
  networkId: number
  volume: string
  timestamp: number
}

export interface TGetTokenPrices {
  address: string
  networkId: number
  timestamp: number
}
export interface TokenPrice {
  address: string
  networkId: number
  volume?: string
  priceUsd: number
}

export interface Entry {
  price: TokenPrice | null
  token: TokenPriceInput
}
