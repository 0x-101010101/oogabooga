import type { AggApi } from '@oogabooga/aggregator-api/types'
import { treaty } from '@oogabooga/core/edenTreaty'
import type { GasAPI } from '@oogabooga/gas-api/types'
import type { IndexerAPI, TimeUnit } from '@oogabooga/indexer/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type {
  ClientService,
  TokenListAPI,
} from '@oogabooga/token-list-api/types'
// import { isTwapApiSupportedChainId } from '@oogabooga/twap'
import type {
  BrahmaDeploymentParams,
  SubAccountDeploymentParams,
  SubscribeToAutomationeParams,
  TwapAPI,
  UserWithdrawParams,
} from '@oogabooga/twap-api/types'
import { type Address, getAddress, type Hex } from 'viem'
import type { GetTradeDataParams } from '@/api/ob-api/types'
import type { UserTwapConsoleWithdraw } from '@/app/twap/lib/types'
import { getChainIdConfig, type SupportedChainIds } from '@/config/env'
import { type ExtractElysiaReturn, isEqualAddress } from '@/lib/utils'

const getInfoClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId)?.OB_API_BASE_URL

  return treaty<InfoApi>(currentApiBaseUrl)
}

const getTokenListClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return treaty<TokenListAPI>(currentApiBaseUrl)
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

const getTwapClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL
  return treaty<TwapAPI>(currentApiBaseUrl)
}

const getAggregatorClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return treaty<AggApi>(currentApiBaseUrl)
}

export const getAggregators = async (chainId: SupportedChainIds) => {
  const aggregatorClient = getAggregatorClient(chainId)
  const { data, error } = await aggregatorClient.aggregator.aggregators.get()

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Aggregators empty response')
  }

  return data
}

export const getTokenList = async (
  chainId: SupportedChainIds,
  client: ClientService,
) => {
  const tokenListClient = getTokenListClient(chainId)
  const tokens = await tokenListClient['token-list'].tokens.get({
    query: {
      chainId: chainId,
      client,
    },
  })
  return tokens.data
}

export const getToken = async (
  address: Address,
  chainId: SupportedChainIds,
  client: ClientService,
) => {
  const tokenListClient = getTokenListClient(chainId)
  const tokens = await tokenListClient['token-list'].tokens.get({
    query: {
      chainId: chainId,
      client,
    },
  })

  return tokens.data?.find((t) => getAddress(t.address) === address)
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
  const routerClient = getRouterClient(chainId)

  const { data, error } = await routerClient.route.price.v1.get({
    query: {},
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data
}

export const getLiquidityProvidersList = async (chainId: SupportedChainIds) => {
  const client = getRouterClient(chainId)

  const { data, error } = await client.route['liquidity-providers'].get({})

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

  const url = `${getChainIdConfig(chainId).OB_API_BASE_URL}/route/swap/v1/?${params}`

  const response = await fetch(url).then((res) => res.json())

  return response as SwapReturn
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

export const getTwapAccountData = async (
  owner: Address,
  chainId: SupportedChainIds,
  feeToken: Address,
) => {
  const twapClient = getTwapClient(chainId)
  const res = await twapClient.twap.user['account'].get({
    query: { chainId, owner, feeToken },
  })

  if (res.error) throw new Error(res.error.value.toString())
  return res.data
}

export const indexTwapTransaction = async (
  txHash: Hex,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const res = await twapClient.twap.deploy['index-transaction'].post({
    chainId,
    txHash,
  })

  if (res.error) throw new Error(res.error.value.toString())
  return res.data
}

export const getTwapUserAutomationsData = async (
  eoa: Address,
  registryId: string,
  chainId: SupportedChainIds,
  status = 0,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.user['automations'].get({
    query: { eoa, status, registryId },
  })

  if (error) throw error
  return data
}

export const getTwapUserTradeHistoryData = async (
  subscriptionId: string,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.user['trade-history'].get({
    query: { subscriptionId },
  })

  if (error) throw error
  return data
}

export const getTwapUserFullTradeHistoryData = async (
  eoa: Address,
  registryId: string,
  chainId: SupportedChainIds,
  status = 0,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.user['full-trade-history'].get({
    query: { eoa, registryId, status },
  })

  if (error) throw error
  return data
}

export const postTwapUserCancellationData = async (
  params: UserWithdrawParams,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.user['cancel-metadata'].post({
    ...params,
  })
  if (error) throw error
  return data
}

export const getTwapUserAccountGenerationMetaData = async (
  params: SubAccountDeploymentParams,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.generate[
    'get-new-account-subscription-meta'
  ].get({
    query: { ...params, metadata: JSON.stringify(params.metadata) },
  })

  if (error) throw error
  return data
}

export const getTwapUserAccuoutAutomationMetaData = async (
  params: SubscribeToAutomationeParams,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.generate[
    'get-existing-account-subscription-meta'
  ].get({
    query: { ...params, metadata: JSON.stringify(params.metadata) },
  })

  if (error) throw error
  return data
}

export const getTwapDeployementStatus = async (
  chainId: SupportedChainIds,
  taskId: string,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.deploy['status'].get({
    query: { chainId, taskId },
  })

  if (error) throw error
  return data
}

export const getTwapUserAccuoutDeploymentMetaData = async (
  params: BrahmaDeploymentParams,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.deploy['sub-account'].post({
    ...params,
  })

  if (error) throw error
  return data
}

export const getTwapTokenGateOverrideFlag = async (
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap['override-booga-flag'].get({
    query: {},
  })

  if (error) throw error
  return data
}

export const getTwapWithdrawalMetadata = async (
  params: UserTwapConsoleWithdraw,
  chainId: SupportedChainIds,
) => {
  const twapClient = getTwapClient(chainId)
  const { data, error } = await twapClient.twap.user.withdraw.post({
    ...params,
  })

  if (error) throw error
  return data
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
