import type {
  LiquidityProvidersSchema,
  RouteSchema,
  TradeDataSchema,
  TradeDataSchemaResult,
  TradeTokenSchema,
} from '@/lib/schemas/trade-data-schema-result'
import type { Address } from 'viem'
import type { z } from 'zod'

export type GetTokenPricesResult = Record<Address, number>

export type GetLiquidityProvidersListResult = LiquidityProvidersType

export type GetTradeDataParams = {
  tokenIn: Address
  tokenOut: Address
  amount: string
  slippage: string
  to?: string // wallet address
  chainId: number
  liquidityProviders?: string[]
}

export type GetTradeDataResult = z.infer<typeof TradeDataSchemaResult>
export type TradeData = z.infer<typeof TradeDataSchema>
export type TradeToken = z.infer<typeof TradeTokenSchema>
export type Route = z.infer<typeof RouteSchema>
export type LiquidityProvidersType = z.infer<typeof LiquidityProvidersSchema>
