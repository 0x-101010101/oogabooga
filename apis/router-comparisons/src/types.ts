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
  stableQuote: bigint
  stableEnhancedQuote: bigint
}

export type RoundSummary = {
  stableWins: number
  stableEnhancedWins: number
  ties: number
  comps: number
}

export type Summary = {
  count: number
  stableWins: number
  stableEnhancedWins: number
  ties: number
  sumStable: bigint
  sumStableEnhanced: bigint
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
