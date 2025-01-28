import type { GetTradeDataParams } from '@/api/ob-api/types'
import { CONFIG, type SupportedChainIds, getChainIdConfig } from '@/config/env'
import { type ExtractElysiaReturn, isEqualAddress } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { IndexerAPI, TimeUnit } from '@oogabooga/indexer/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { OogaBucksAPI } from '@oogabooga/oogabucks-api/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type {
  ClientService,
  TokenListAPI,
} from '@oogabooga/token-list-api/types'
import type { CompetitionApi } from '@oogabooga/trading-competition-api'
import type { Address, Hex } from 'viem'

const oogaBucksClient = edenTreaty<OogaBucksAPI>(`${CONFIG.OOGA_BUCKS_API}`)

const getInfoClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return edenTreaty<InfoApi>(currentApiBaseUrl)
}

const getTokenListClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return edenTreaty<TokenListAPI>(currentApiBaseUrl)
}

const getIndexerClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return edenTreaty<IndexerAPI>(currentApiBaseUrl)
}

const getRouterClient = (chainId: SupportedChainIds) => {
  const currentApiBaseUrl = getChainIdConfig(chainId).OB_API_BASE_URL

  return edenTreaty<RouterAPI>(currentApiBaseUrl)
}

const getCompetitionClient = () => {
  return edenTreaty<CompetitionApi>(CONFIG.TRADING_COMPETITION_API_URL)
}

export const getTCLeaderboard = async (
  chainId: SupportedChainIds,
  user: Address,
) => {
  const indexerClient = getIndexerClient(chainId)

  const data = await indexerClient.indexer.analytics.trading.leaderboard.get({
    $query: {
      user,
      page: 0,
      size: 15_000, // todo remove once pagination is implemented
    },
  })

  return data?.data?.results
}

export const getUserTCanalytics = async (
  chainId: SupportedChainIds,
  address: Address,
) => {
  const indexerClient = getIndexerClient(chainId)
  const data = await indexerClient.indexer.analytics.trading.user.get({
    $query: {
      address,
    },
  })

  return data?.data
}

export const signUpForCompetition = async (
  address: Address,
  twitterUsername: string | null,
) => {
  if (!twitterUsername) return null

  const competitionClient = getCompetitionClient()
  const data = await competitionClient.register.post({
    user: address,
    twitterUsername,
  })

  return data.data
}

export const getSignupToken = async () => {
  const competitionClient = getCompetitionClient()
  const res = await competitionClient.twitter.request.post({
    callbackUrl: `${CONFIG.OB_URL}competition`,
  })
  return res.data?.url
}

export const registerCompetition = async (
  oAuthToken: string,
  oAuthVerifier: string,
  address: Address,
) => {
  const competitionClient = getCompetitionClient()
  const res = await competitionClient.twitter.register.post({
    oauth_token: oAuthToken,
    oauth_verifier: oAuthVerifier,
    address,
  })
  if (res.error) {
    throw new Error(res.error.message)
  }
  return res.data
}

export const getTokenList = async (
  chainId: SupportedChainIds,
  client: ClientService,
) => {
  const tokenListClient = getTokenListClient(chainId)
  const tokens = await tokenListClient['token-list'].tokens.get({
    $query: {
      chainId: chainId.toString(),
      client,
    },
  })
  return tokens.data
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

export const checkRewardStatus = async (address: Address, code: string) => {
  const result = await oogaBucksClient.rewards.status.put({
    address,
    code,
  })

  if (result.error) {
    throw new Error('Volume checkObCodeResult response')
  }

  if (!result.data) {
    throw new Error('Empty checkObCodeResult response')
  }

  return result.data
}

export const getSwapEvents = async (
  chainId: SupportedChainIds,
  page: number,
  size: number,
  address?: Address,
  hash?: Hex,
) => {
  const $query: {
    page?: number
    size?: number
    address?: Address
    hash?: Hex
  } = { page, size }
  if (address) {
    $query.address = address
  }
  if (hash) {
    $query.hash = hash
  }

  const indexerClient = getIndexerClient(chainId)

  const { data: txData, error: txError } =
    await indexerClient.indexer.analytics.transactions.history.get({
      $query,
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

export const getUserSwapEvents = async (
  chainId: SupportedChainIds,
  page: number,
  size: number,
  address: Address,
) => getSwapEvents(chainId, page, size, toLowerCaseAddress(address))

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
    $query: {},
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
        $query: { interval },
      }),
      indexerClient.indexer.analytics.users.new.get({
        $query: { interval },
      }),
      indexerClient.indexer.analytics.users.returning.get({
        $query: { interval },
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
      $query: { interval },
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
      $query: { interval },
    })

  if (volumeError) {
    throw new Error('Wrong volume analytics response')
  }

  if (!volumeData) {
    throw new Error('Volume analytics empty response')
  }

  return volumeData
}
// App analytics requests end

// OogaBucks analytics requests
export const getHolders = async (chainId: SupportedChainIds) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.holders.get()

  if (error) {
    throw new Error('Wrong  response')
  }

  return data
}

export const getConvertTxn = async (chainId: SupportedChainIds) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.convert.txn.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getHoldersCumulative = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.holders.cumulative.get({
      $query: { interval },
    })

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}
export const getConvertVolume = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.convert.volume.get({
      $query: { interval },
    })

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getClaimVolume = async (
  chainId: SupportedChainIds,
  interval: TimeUnit,
) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.claim.volume.get({
      $query: { interval },
    })

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getClaimTxn = async (chainId: SupportedChainIds) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.claim.txn.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getHoldingStats = async (chainId: SupportedChainIds) => {
  const indexerClient = getIndexerClient(chainId)
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.general.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

// OogaBucks analytics requests end
