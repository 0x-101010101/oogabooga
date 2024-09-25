import type { Address, Hex } from 'viem'

export type SwapRaw = {
  timestamp_: string
  sender: Address
  inputToken: Address
  outputToken: Address
  amountOut: string
  inputAmount: string
  transactionHash_: Hex
}

export type Route = {
  timestamp: number
  from: Address
  tokenIn: Address
  tokenOut: Address
  amountIn: bigint
  amountOut: bigint
  transactionHash: Hex
}
