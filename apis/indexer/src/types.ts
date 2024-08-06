import type { Address, Hex } from 'viem'
import type { SUPPORTED_CHAINS } from './config.ts'

export type SwapRaw = {
  id: Hex
  block_number: string
  timestamp_: string
  sender: Address
  inputToken: Address
  outputToken: Address
  amountOut: string
  inputAmount: string
}

export interface RouteRaw {
  id: Hex
  block_number: string
  timestamp_: string
  from: Address
  tokenIn: Address
  tokenOut: Address
  amountIn: string
  amountOut: string
}

export interface Route {
  id: Hex
  blockNumber: bigint
  timestamp: number
  from: Address
  tokenIn: Address
  tokenOut: Address
  amountIn: bigint
  amountOut: bigint
}

export interface TokenInfo {
  chainId: number
  decimals: number
  symbol: string
  name: string
  id: string
  isNative: boolean
  isToken: boolean
  tokenUri: string
  address: Address
}

export const ChainId = {
  BERCHAIN_ARTIO: 80085,
  BERCHAIN_BARTIO: 80084,
}

export type Stats = {
  integrations: number
  totalVolume: number
  uniqueUsers: Set<Address>
}

export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]
