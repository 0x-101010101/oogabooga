import type { Static } from '@oogabooga/core/elysia'
import type {
  liquidityProvidersSchema,
  querySwapSchema,
} from '@oogabooga/router-api/types'
import type { Address, Hex } from 'viem'
import type { ExtractElysiaReturn } from '@/lib/utils'
import type {
  getAggregators,
  getGeneralAnalytics,
  getNotificationBanners,
  getTokenList,
  getTokenPrices,
  getTokenVolumeStats,
  getTradeData,
  getTwapAccountData,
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
export const tags = [
  'featured',
  'memecoins',
  'stablecoins',
  'rebase',
  'bluechip',
  'custom',
] as const
export type Tag = (typeof tags)[number]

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

export type Swap = {
  tokenIn: Address
  tokenOut: Address
  blockNumber: number
  txnHash: string
}

export type Notification = Awaited<
  ReturnType<typeof getNotificationBanners>
>[number]

export type TwapAccount = ExtractElysiaReturn<typeof getTwapAccountData>

export type AggregatorMeta = Awaited<ReturnType<typeof getAggregators>>[number]

export function isProviderInList(
  providers: LiquidityProvidersType,
  provider: LiquidityProvider,
): boolean {
  return (providers as readonly LiquidityProvider[]).includes(provider)
}

export function getProviderIndex(
  providers: LiquidityProvidersType,
  provider: LiquidityProvider,
): number {
  return (providers as readonly LiquidityProvider[]).indexOf(provider)
}
