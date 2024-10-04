import type { GetTradeDataParams } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import type { ExtractElysiaReturn } from '@/lib/utils'
import { edenTreaty } from '@elysiajs/eden'
import type { IndexerAPI } from '@oogabooga/indexer/src/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { RouterAPI } from '@oogabooga/router-api/src/types'
import type { TokenListAPI } from '@oogabooga/token-list-api'

const client = edenTreaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)
const tokenListClient = edenTreaty<TokenListAPI>(`${CONFIG.OB_API_BASE_URL}`)
const indexerClient = edenTreaty<IndexerAPI>(`${CONFIG.OB_API_BASE_URL}`)
const routerClient = edenTreaty<RouterAPI>(`${CONFIG.OB_API_BASE_URL}`)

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

export const getTokenPrices = async (chainId: number) => {
  const { data, error } = await routerClient.route.price.v1[chainId]!.get({
    $query: {},
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data
}

export const getLiquidityProvidersList = async () => {
  const { data, error } = await routerClient.route['liquidity-providers'].get(
    {},
  )

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Liquidity providers empty response')
  }

  return data
}

export const getToken = async (address: string, chainId: number) => {
  const { data, error } = await routerClient.route.token.v1[chainId][
    address
  ].get({})

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token empty response')
  }

  return data
}

type SwapReturn = ExtractElysiaReturn<
  (typeof routerClient.route.swap.v1)[string]['get']
>['data']

// TODO: support multiple chains
export const getTradeData = async (
  chainId: number,
  {
    tokenIn,
    tokenOut,
    amount,
    to,
    maxSlippage: slippage,
    liquidityProviders,
  }: GetTradeDataParams,
) => {
  // Required
  const params = new URLSearchParams({
    tokenIn,
    tokenOut,
    amount: amount.toString(),
  })
  // Optional
  if (to) params.append('to', to)
  if (slippage) params.append('maxSlippage', slippage.toString())
  liquidityProviders?.forEach((lp) => {
    params.append('liquidityProviders', lp)
  })

  const url = `${CONFIG.OB_API_BASE_URL}/route/swap/v1/${chainId}/?${params}`

  const response = await fetch(url).then((res) => res.json())

  return response as SwapReturn
}
