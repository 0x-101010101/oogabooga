import type { Safe, SafePromise, SafeResult } from '@oogabooga/core'
import type { Address, Hex } from 'viem'
import type { AggregatorId } from '../types'

export type SwapQuoteParams = {
  tokenIn: Address // address
  tokenOut: Address // address
  amount: bigint
  to: Address
  maxSlippage: number
}

// Internal connector response - what aggregators return
export type SwapQuoteResponse =
  | {
      status: 'Success'
      amountIn: bigint
      aggregator: Exclude<AggregatorId, 'oogaBooga'>
      amountOut: bigint
      fee: bigint
      value: bigint
      internalData: {
        internalRouterAddr: Address // Internal aggregator router address
        internalCalldata: Hex // Internal aggregator calldata
      }
    }
  | {
      status: 'Success'
      amountIn: bigint
      aggregator: 'oogaBooga'
      amountOut: bigint
      fee: bigint
      value: bigint
      internalData: {
        internalRouterAddr: Address // Internal aggregator router address
        oogaCalldata: {
          referralCode: number
          swapTokenInfo: {
            inputToken: Address
            inputAmount: bigint
            outputToken: Address
            outputQuote: bigint
            outputMin: bigint
            outputReceiver: Address
          }
          pathDefinition: Hex
          executor: Address
        }
      }
    }
  | {
      status: 'NoWay'
      aggregator: AggregatorId
      blockNumber?: number
    }

// Wrapped execution quote - ready for on-chain execution
export type SimulatedQuote = {
  status: 'Success'
  amountIn: bigint
  aggregator: AggregatorId
  amountOut: bigint
  fee: bigint
  value?: bigint
  priceImpact?: number
  gas: bigint
  routerAddr: Address // OBRouter address for execution
  calldata: Hex // OBRouter calldata for execution
  simulationAmountOut: bigint
}

export interface AggregatorConnector {
  name: AggregatorId
  getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse>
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
