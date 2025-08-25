import type { Address } from 'viem'
import type { routerComparisonsApi } from '.'

export type RouteStatus = 'Success' | 'Partial'

export type RouteSuccessWithExecution = {
  status: RouteStatus
  newPricing: boolean
  timestamp: number
  swapTokenInfo: {
    inputToken: Address
    inputAmount: string
    outputToken: Address
    outputQuote: string
  }
}

export type App = typeof routerComparisonsApi
