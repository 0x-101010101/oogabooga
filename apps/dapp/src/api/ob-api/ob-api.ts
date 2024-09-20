import type {
  GetLiquidityProvidersListResult,
  GetTokenPricesResult,
  GetTradeDataParams,
  GetTradeDataResult,
} from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import {
  LiquidityProvidersSchema,
  TradeDataSchemaResult,
} from '@/lib/schemas/trade-data-schema-result'
import type { Token } from '@/lib/types'
import { treaty } from '@elysiajs/eden'
import type { IndexerAPI } from '@oogabooga/indexer/src/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { TokenListAPI } from '@oogabooga/token-list-api'

const client = treaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)
const tokenListClient = treaty<TokenListAPI>(`${CONFIG.OB_API_BASE_URL}`)
const indexerClient = treaty<IndexerAPI>(`${CONFIG.OB_API_BASE_URL}`)

export const getTokenList = async () => {
  const tokens = await tokenListClient['token-list'].tokens.get()
  return tokens.data
}

export const getNotificationBanners = async () => {
  const notifications = await client.info.notifications.get()

  if (!notifications.data) {
    return []
  }

  return notifications.data
}

export const getAPY = async () => {
  const { data } = await indexerClient.indexer.apy.get()
  if (!data) {
    return 0
  }

  return data.apy
}

export const getTokenPrices = (
  chainId: number,
): Promise<GetTokenPricesResult> =>
  fetch(`${CONFIG.OB_API_BASE_URL}/route/price/v1/${chainId}`).then((res) =>
    res.json(),
  )

export const getLiquidityProvidersList =
  async (): Promise<GetLiquidityProvidersListResult> => {
    const result = await fetch(
      `${CONFIG.OB_API_BASE_URL}/route/liquidity-providers`,
    ).then((res) => res.json())

    return LiquidityProvidersSchema.parse(result)
  }

export const getToken = (address: string, chainId: number): Promise<Token> =>
  fetch(`${CONFIG.OB_API_BASE_URL}/route/token/v1/${chainId}/${address}`).then(
    (res) => res.json(),
  )

// TODO: support multiple chains
export const getTradeData = async ({
  tokenIn,
  tokenOut,
  amount,
  to,
  slippage,
  chainId,
  liquidityProviders,
}: GetTradeDataParams): Promise<GetTradeDataResult> => {
  // Required
  const params = new URLSearchParams({
    tokenIn,
    tokenOut,
    amount,
  })
  // Optional
  if (to) params.append('to', to)
  if (slippage) params.append('maxSlippage', slippage)
  liquidityProviders?.forEach((lp) => {
    params.append('liquidityProviders', lp)
  })

  const url = `${CONFIG.OB_API_BASE_URL}/route/swap/v1/${chainId}/?${params}`

  const response = await fetch(url).then((res) => res.json())

  return TradeDataSchemaResult.parse(response)
}
