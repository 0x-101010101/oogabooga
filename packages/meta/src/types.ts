import type { SafePromise } from '@oogabooga/core'
import { ChainId } from '@oogabooga/graph/chain'

import type { Address, Hex } from 'viem'

export interface SwapTokenInfo {
  inputToken: Address
  inputAmount: bigint
  outputToken: Address
  outputQuote: bigint
  outputMin: bigint
  outputReceiver: Address
}

export interface SwapParameters {
  tokenInfo: SwapTokenInfo
  pathDefinition: Hex
  executor: Address
  referralCode: number
}

export interface EncodedSwapData {
  calldata: Hex
  estimatedGas: bigint
}

export interface AggregatorSwapParameters {
  tokenInfo: SwapTokenInfo
  outputToken: Address
  aggregatorRouter: Address
  aggregatorData: Hex
  aggregatorType: number
  executor: Address
  referralCode: number
  quote: bigint
  value: bigint
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

export const aggregatorIds = [
  'hyperBloom',
  'liquidSwap',
  'openOcean',
  'kyberSwap',
  'oogaBooga',
  'lifi',
  'bebop',
  'gluex',
  'enso',
  'eisen',
  'hyperflow',
  'fibrous',
  'nordstern',
] as const

export type AggregatorId = (typeof aggregatorIds)[number]

export const AGGREGATORS_BY_CHAIN = {
  [ChainId.HYPER_EVM]: [
    'hyperBloom',
    'openOcean',
    'liquidSwap',
    'kyberSwap',
    'oogaBooga',
    'lifi',
    'bebop',
    'gluex',
    'enso',
    'eisen',
    'hyperflow',
    'fibrous',
    'nordstern',
  ],
  [ChainId.BERACHAIN]: ['oogaBooga'],
  [ChainId.MONAD]: ['oogaBooga'],
} as const satisfies Partial<Record<ChainId, AggregatorId[]>>

export type ChainAggregators<T extends ChainId = ChainId> =
  T extends keyof typeof AGGREGATORS_BY_CHAIN
    ? (typeof AGGREGATORS_BY_CHAIN)[T][number]
    : never

// Aggregator response types
export type AggregatorResponse = {
  id: AggregatorId
  displayName: string
  logoUrl: string
}

export type AggregatorsListResponse = AggregatorResponse[]

export type SwapQuoteParams = {
  tokenIn: Address // address
  tokenOut: Address // address
  amount: bigint
  to: Address
  maxSlippage: number
  referralCode: number
  timeout?: number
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
      gas?: bigint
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

export interface AggregatorConnector {
  name: AggregatorId
  getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse>
}

export type SuccessfulQuote = Extract<SwapQuoteResponse, { status: 'Success' }>

export type SimulationResult = {
  successful: SimulatedQuote[]
  unsuccessful: Error[]
}

export interface WrapCalldataParams {
  amountIn: bigint
  quote: SuccessfulQuote
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
  executor: Address
  routerAddr: Address
  aggregatorType: number
  aggregatorCommandCode: number
  referralCode?: number
}

export type WrappedQuote = SuccessfulQuote & {
  routerAddr: Address
  calldata: Hex
}

export type SimulatedQuote = WrappedQuote & {
  gas: bigint
  simulationAmountOut: bigint
}

export type SimulatedQuoteWithPriceImpact = SimulatedQuote & {
  priceImpact: number | null
  minAmountOut: bigint
}

export type WrappedQuoteWithPriceImpact = WrappedQuote & {
  priceImpact: number | null
  minAmountOut: bigint
}

export type QuoteWithPriceImpactAndSlippage =
  | SimulatedQuoteWithPriceImpact
  | WrappedQuoteWithPriceImpact

export type SimulatedQuoteWithoutInternalData = Omit<
  SimulatedQuoteWithPriceImpact,
  'internalData'
>

export type SimulatedQuoteWithoutInternalDataAndExecutionData = Omit<
  SimulatedQuoteWithoutInternalData,
  'routerAddr' | 'calldata'
>

export type WrappedQuoteWithoutInternalDataAndExecutionData = Omit<
  WrappedQuoteWithPriceImpact,
  'routerAddr' | 'calldata'
>

export type CallResult = {
  status: 'success' | 'failure'
  data: Hex
  gasUsed: bigint
  error?: Error
}
