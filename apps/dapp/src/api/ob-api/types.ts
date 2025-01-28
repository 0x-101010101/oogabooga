import type { ExtractElysiaReturn } from '@/lib/utils'
import type {
  liquidityProvidersSchema,
  querySwapSchema,
} from '@oogabooga/router-api/types'
import type { Static } from 'elysia'
import type { Address, Hex } from 'viem'
import type {
  getGeneralAnalytics,
  getTCLeaderboard,
  getTokenList,
  getTokenPrices,
  getTokenVolumeStats,
  getTradeData,
  registerCompetition,
} from './ob-api'

export type GetTradeDataParams = Static<typeof querySwapSchema>
export type LiquidityProvidersType = Static<typeof liquidityProvidersSchema>
export type LiquidityProvider = LiquidityProvidersType[number]
export type TradeDataResult = Awaited<ReturnType<typeof getTradeData>>
type PartialSuccesfulTradeData = Extract<
  TradeDataResult,
  { status: 'Success' | 'Partial' }
>
export type TradeToken = PartialSuccesfulTradeData['tokens'][number]
export type TokenPricesResult = Awaited<ReturnType<typeof getTokenPrices>>
export type TokenVolumeStats = ExtractElysiaReturn<typeof getTokenVolumeStats>

type Tokens = ExtractElysiaReturn<typeof getTokenList>
export type Token = Tokens[number]
export type Tag = NonNullable<Token['tags']>[number]

type GeneralAnalyticsResult = ExtractElysiaReturn<typeof getGeneralAnalytics>
export type VolumeData = GeneralAnalyticsResult['totalVolumesByToken']
export type TransactionHistoryItem = {
  txHash: Hex
  amountOut: bigint
  inputAmount: bigint
  timestamp: number
  blockNumber: number
  sender: Address
  inputToken: Address
  outputToken: Address
}

export type CallData = Awaited<ReturnType<typeof registerCompetition>>
export type TCLeaderBoard = Awaited<ReturnType<typeof getTCLeaderboard>>
export type TCLeaderBoardItem = NonNullable<TCLeaderBoard>['results'][number]
export type OBTradingStatus = TCLeaderBoardItem['status']

export type Swap = {
  tokenIn: Address
  tokenOut: Address
  blockNumber: number
  txnHash: string
}
