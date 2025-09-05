import type { PricingMode } from '@oogabooga/graph/tines'
import type { Address } from 'viem'
import type { routerComparisonsApi } from '.'

export type RouteStatus = 'Success' | 'Partial'

export type RouteSuccessWithExecution = {
  status: RouteStatus
  pricingMode: PricingMode
  timestamp: number
  swapTokenInfo: {
    inputToken: Address
    inputAmount: string
    outputToken: Address
    outputQuote: string
  }
}

export type RouterComparisonsApi = typeof routerComparisonsApi

export type TradeCompare = {
  timestamp: number
  inputToken: Address
  outputToken: Address
  inputAmount: bigint
  newQuote: bigint
  oldQuote: bigint
}

export type RoundSummary = {
  newWins: number
  oldWins: number
  ties: number
  comps: number
}

export type Summary = {
  count: number
  newWins: number
  oldWins: number
  ties: number
  sumNew: bigint
  sumOld: bigint
}
export type RouteEntry = {
  status: RouteStatus // "Success" or other strings
  pricingMode: PricingMode
  timestamp: number
  swapTokenInfo: {
    inputToken: Address
    inputAmount: string
    outputToken: Address
    outputQuote: string
  }
}
