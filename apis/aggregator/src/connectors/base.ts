import type { Safe, SafePromise, SafeResult } from '@oogabooga/core'
import type { Address, Hex } from 'viem'
import type { AggregatorId } from '../types'

export type SwapQuoteParams = {
  tokenIn: Address // address
  tokenOut: Address // address
  amount: bigint
  to?: Address
  maxSlippage: number
}

export type SwapQuoteResponse =
  | {
      status: 'Success'
      amountIn: bigint
      aggregator: AggregatorId
      amountOut: bigint
      priceImpact: number
      fee: bigint
      gas: bigint
      route: unknown
      value?: bigint
      routerAddr?: Address
      calldata?: Hex
      blockNumber?: number
    }
  | {
      status: 'NoWay'
      aggregator: AggregatorId
      blockNumber?: number
    }

export interface AggregatorConnector {
  name: AggregatorId
  getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse>
  // getTokens(): SafePromise<Omit<RToken, 'tokenId'>[]>
}

export type SuccessfulQuote = Extract<SwapQuoteResponse, { status: 'Success' }>

export function isSuccessfulQuote(
  quoteResult: Safe<SwapQuoteResponse>,
): quoteResult is SafeResult<SuccessfulQuote> {
  const [err, quote] = quoteResult

  if (err) {
    return false
  }

  if (quote.status === 'NoWay') {
    return false
  }

  return true
}
