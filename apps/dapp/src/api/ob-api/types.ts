import type {
  liquidityProvidersSchema,
  querySwapSchema,
} from '@oogabooga/router-api/src/handlers/swap/schema'
import type { Static } from 'elysia'
import type { getTokenPrices, getTradeData } from './ob-api'

export type GetTradeDataParams = Static<typeof querySwapSchema>
export type LiquidityProvidersType = Static<typeof liquidityProvidersSchema>
export type LiquidityProvider = LiquidityProvidersType[number]
export type GetLiquidityProvidersListResult = LiquidityProvidersType
export type TradeDataResult = Awaited<ReturnType<typeof getTradeData>>
export type PartialSuccesfulTradeData = Extract<
  TradeDataResult,
  { status: 'Success' | 'Partial' }
>
export type TradeToken = PartialSuccesfulTradeData['tokens'][number]
export type TokenPricesResult = Awaited<ReturnType<typeof getTokenPrices>>
