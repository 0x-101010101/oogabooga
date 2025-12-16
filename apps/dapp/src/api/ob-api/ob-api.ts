import { treaty } from '@oogabooga/core/edenTreaty'
import type { GasAPI } from '@oogabooga/gas-api/types'
import type { IndexerAPI, TimeUnit } from '@oogabooga/indexer/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { MetaAPI } from '@oogabooga/meta-api/types'
import type { PublicAPI } from '@oogabooga/public-api/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { type Address, getAddress, type Hex, zeroAddress } from 'viem'
import type { GetTradeDataParams } from '@/api/ob-api/types'
import { getChainIdConfig, type SupportedChainIds } from '@/config/env'
import { type ExtractElysiaReturn, isEqualAddress } from '@/lib/utils'

const getInfoClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId)?.OB_API_BASE_URL

  return treaty<InfoApi>(currentApiBaseUrl)
}

const getIndexerClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).ANALYTICS_API_BASE_URL

  return treaty<IndexerAPI>(currentApiBaseUrl)
}

const getRouterClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return treaty<RouterAPI>(currentApiBaseUrl)
}

const getGasClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL
  return treaty<GasAPI>(currentApiBaseUrl)
}

const getMetaAggregatorClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return treaty<MetaAPI>(currentApiBaseUrl)
}

const getPublicAPIClient = (chainId: SupportedChainIds) => {
  const publicApiBaseUrl = getChainIdConfig(chainId).PUBLIC_API_BASE_URL

  return treaty<PublicAPI>(publicApiBaseUrl)
}

export const getAggregators = async (chainId: SupportedChainIds) => {
  const aggregatorClient = getMetaAggregatorClient(chainId)
  const { data, error } = await aggregatorClient.meta.aggregators.get()

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Aggregators empty response')
  }

  return data
}

export const getTokenList = async (chainId: SupportedChainIds) => {
  const client = getPublicAPIClient(chainId)
  const { data, error } = await client.v1.tokens.get({})

  if (error) {
    throw error
  }

  return data?.map((token: (typeof data)[number]) => ({
    ...token,
    isNative: isEqualAddress(token.address, zeroAddress),
  }))
}

export const getToken = async (
  address: Address,
  chainId: SupportedChainIds,
) => {
  const client = getPublicAPIClient(chainId)
  const { data, error } = await client.v1.tokens.get({})

  if (error) {
    throw error
  }

  const token = data?.find(
    (t: (typeof data)[number]) => getAddress(t.address) === address,
  )
  return token
    ? { ...token, isNative: isEqualAddress(token.address, zeroAddress) }
    : undefined
}

export const getNotificationBanners = async (chainId: SupportedChainIds) => {
  const client = getInfoClient(chainId)
  const notifications = await client.info.notifications.get()

  if (!notifications.data) {
    return []
  }

  return notifications.data
}

export const getAPY = async (chainId: SupportedChainIds) => {
  const client = getIndexerClient(chainId)
  const { data } = await client.indexer.apy.get()
  if (!data) {
    return 0
  }

  return data.apy
}

export const getTokenPrices = async (chainId: SupportedChainIds) => {
  const client = getPublicAPIClient(chainId)

  const { data, error } = await client.v1.prices.get({
    query: { currency: 'USD' },
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data.reduce(
    (acc, { address, price }) => {
      acc[address.toLowerCase()] = price
      return acc
    },
    {} as Record<string, number>,
  )
}

export const getLiquidityProvidersList = async (chainId: SupportedChainIds) => {
  const client = getPublicAPIClient(chainId)

  const { data, error } = await client.v1['liquidity-sources'].get({})

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Liquidity providers empty response')
  }

  return data
}

export const getTradeData = async (
  chainId: SupportedChainIds,
  {
    tokenIn,
    tokenOut,
    amount,
    to,
    maxSlippage: slippage,
    liquidityProviders,
  }: GetTradeDataParams,
) => {
  const routerClient = getRouterClient(chainId)
  type SwapReturn = ExtractElysiaReturn<
    (typeof routerClient.route.swap.v1)['get']
  >['data']

  const params = new URLSearchParams({
    tokenIn,
    tokenOut,
    amount: amount.toString(),
  })
  if (to) params.append('to', to)
  if (slippage) params.append('slippage', slippage.toString())
  liquidityProviders?.forEach((lp) => {
    params.append('liquiditySources', lp)
  })

  const url = `${getChainIdConfig(chainId).PUBLIC_API_BASE_URL}/v1/swap?${params}`
  const response = await fetch(url).then((res) => res.json())

  if (!response || !response.route) {
    return {
      status: 'NoWay',
      blockNumber: 0,
      hasExecutionArgs: false,
      competitors: [],
    } as SwapReturn
  }

  if (response.status === 'NoWay') {
    return {
      ...response,
      hasExecutionArgs: false,
      competitors: [],
    } as SwapReturn
  }

  const mappedRoute = response.route.map((r: { liquiditySource: string }) => ({
    ...r,
    liquidityProvider: r.liquiditySource,
  }))

  const baseResponse = {
    ...response,
    swapPrice: response.price,
    gasSpent: response.gas,
    route: mappedRoute,
    competitors: [],
  }

  if (response.hasExecutionParams) {
    return {
      ...baseResponse,
      hasExecutionArgs: true,
      routerArgs: {
        ...response.routerParams,
        txdata: response.tx.data,
      },
    } as SwapReturn
  }

  return {
    ...baseResponse,
    hasExecutionArgs: false,
  } as SwapReturn
}

export const getFeesGasData = async (chainId: SupportedChainIds) => {
  const gasClient = getGasClient(chainId)
  type GasReturn = ExtractElysiaReturn<
    (typeof gasClient.gas)['gas-fees']['get']
  >['data']

  const gasParams = new URLSearchParams({ chainId: chainId.toString() })
  const gasUrl = `${getChainIdConfig(chainId).OB_API_BASE_URL}/gas/gas-fees?${gasParams}`
  const gasResponse = await fetch(gasUrl).then((res) => res.json())

  return gasResponse as GasReturn
}

export const getPriceGasData = async (chainId: SupportedChainIds) => {
  const gasClient = getGasClient(chainId)
  type GasReturn = ExtractElysiaReturn<
    (typeof gasClient.gas)['gas-price']['get']
  >['data']

  const gasParams = new URLSearchParams({ chainId: chainId.toString() })
  const gasUrl = `${getChainIdConfig(chainId).OB_API_BASE_URL}/gas/gas-price?${gasParams}`
  const gasResponse = await fetch(gasUrl).then((res) => res.json())

  return gasResponse as GasReturn
}

export const getSwapEvents = async (
  chainId: SupportedChainIds,
  page: number,
  size: number,
  address?: Address,
  hash?: Hex,
  token?: Address,
) => {
  const query: {
    page?: number
    size?: number
    address?: Address
    hash?: Hex
    token?: Address
    chainId: SupportedChainIds
  } = { page, size, chainId }
  if (address) {
    query.address = address
  }
  if (hash) {
    query.hash = hash
  }

  if (token) {
    query.token = token
  }

  const indexerClient = getIndexerClient(chainId)

  const { data: txData, error: txError } =
    await indexerClient.indexer.analytics.transactions.history.get({
      query,
    })

  if (txError) {
    throw new Error('Wrong transaction history response')
  }

  if (!txData) {
    throw new Error('Volume transaction history response')
  }

  return txData.map((tx) => ({
    ...tx,
    txHash: tx.txHash,
    inputAmount: BigInt(tx.inputAmount),
    amountOut: BigInt(tx.amountOut),
    timestamp: new Date(tx.timestamp).getTime(),
  }))
}

export const getSwapEventByTxnHash = async (
  chainId: SupportedChainIds,
  page: number,
  size: number,
  hash: Hex,
) => getSwapEvents(chainId, page, size, undefined, hash)

export const checkAddress = async (address: Address) => {
  const res = await fetch(
    'https://api.hypernative.xyz/assets/reputation/addresses',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': 'PkfKSYs3SW35jUgLbL42',
        'x-client-secret': 'pPP%hKW4KQItr8fUJd#bdsMIOl12Y@NyS4l&P29l',
      },
      body: JSON.stringify({
        addresses: [address],
        chains: [],
        flagIds: [],
      }),
    },
  )

  if (!res.ok) {
    // Accepting if the API is failing
    return true
  }
  const json = await res.json()

  if (!isEqualAddress(address, json.data[0].address)) {
    return true
  }

  return json.data[0].recommendation !== 'Deny'
}

// App analytics requests
export const getGeneralAnalytics = async (chainId: SupportedChainIds) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } = await indexerClient.indexer.analytics.general.get({
    query: {
      chainId,
    },
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('General analytics empty response')
  }

  return data
}

export const getUsersStats = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const [totalUsersResult, newUsersResult, returningUsersResult] =
    await Promise.all([
      indexerClient.indexer.analytics.users.total.get({
        query: { interval, chainId },
      }),
      indexerClient.indexer.analytics.users.new.get({
        query: { interval, chainId },
      }),
      indexerClient.indexer.analytics.users.returning.get({
        query: { interval, chainId },
      }),
    ])

  const { data: totalUsers, error: totalUsersError } = totalUsersResult
  const { data: newUsers, error: newUsersError } = newUsersResult
  const { data: returningUsers, error: returningUsersError } =
    returningUsersResult

  if (totalUsersError || newUsersError || returningUsersError) {
    throw totalUsersError || newUsersError || returningUsersError
  }

  if (!totalUsers || !newUsers || !returningUsers) {
    throw new Error('Wrong users analytics response')
  }

  const mergedData = totalUsers.map((user) => {
    const newUser = newUsers.find(
      (nu) => nu.dateBucket === user.dateBucket,
    ) || { newUsers: 0 }
    const returningUser = returningUsers.find(
      (ru) => ru.dateBucket === user.dateBucket,
    ) || { returningUsers: 0 }

    return {
      date: user.dateBucket,
      totalUsers: user.totalUsers,
      newUsers: newUser.newUsers,
      returningUsers: returningUser.returningUsers,
    }
  })

  return mergedData
}
export const getTransactionsStats = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const { data: transactionsData, error: transactionsError } =
    await indexerClient.indexer.analytics['transactions'].get({
      query: { interval, chainId },
    })

  if (transactionsError) {
    throw new Error('Wrong transactions analytics response')
  }

  if (!transactionsData) {
    throw new Error('Transactions analytics empty response')
  }

  return transactionsData
}

export const getTokenVolumeStats = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const { data: volumeData, error: volumeError } =
    await indexerClient.indexer.analytics['tokens-volume'].get({
      query: { interval, chainId },
    })

  if (volumeError) {
    throw new Error('Wrong volume analytics response')
  }

  if (!volumeData) {
    throw new Error('Volume analytics empty response')
  }

  return volumeData
}
