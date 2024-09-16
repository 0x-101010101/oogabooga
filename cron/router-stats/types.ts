import type { Address, Hex } from 'viem'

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
