import type { ExtractElysiaReturn } from '@/lib/utils'
import type {
  liquidityProvidersSchema,
  querySwapSchema,
} from '@oogabooga/router-api/src/handlers/swap/schema'
import type { Static } from 'elysia'
import type { Address, Hex } from 'viem'
import type {
  getGeneralAnalytics,
  getTokenList,
  getTokenPrices,
  getTokenVolumeStats,
  getTradeData,
  getUsersStats,
} from './ob-api'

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
export type UserStatsData = ExtractElysiaReturn<typeof getUsersStats>
export type TokenVolumeStats = ExtractElysiaReturn<typeof getTokenVolumeStats>

type Tokens = ExtractElysiaReturn<typeof getTokenList>
export type Token = Tokens[number]
export type Tag = NonNullable<Token['tags']>[number]

export type GeneralAnalyticsResult = ExtractElysiaReturn<
  typeof getGeneralAnalytics
>
export type VolumeData = GeneralAnalyticsResult['totalVolumesByToken']
export type TransactionHistoryItem = {
  txHash: Hex
  amountOut: bigint
  inputAmount: bigint
  timestamp: number
  blockNumber: string
  sender: Address
  inputToken: Address
  outputToken: Address
}
