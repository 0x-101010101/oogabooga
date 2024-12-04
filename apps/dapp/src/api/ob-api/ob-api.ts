import type { GetTradeDataParams } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import { type ExtractElysiaReturn, isEqualAddress } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { IndexerAPI, TimeUnit } from '@oogabooga/indexer/types'
import type { InfoApi } from '@oogabooga/info-api'
import type { OogaBucksAPI } from '@oogabooga/oogabucks-api/src/type'
import type { RouterAPI } from '@oogabooga/router-api/src/types'
import type { TokenListAPI } from '@oogabooga/token-list-api'
import type { Address, Hex } from 'viem'

const client = edenTreaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)
const tokenListClient = edenTreaty<TokenListAPI>(`${CONFIG.OB_API_BASE_URL}`)
const indexerClient = edenTreaty<IndexerAPI>(`${CONFIG.OB_API_BASE_URL}`)
const routerClient = edenTreaty<RouterAPI>(`${CONFIG.OB_API_BASE_URL}`)
const oogaBucksClient = edenTreaty<OogaBucksAPI>(`${CONFIG.OOGA_BUCKS_API}`)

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
    inputAmount: BigInt(tx.inputAmount),
    amountOut: BigInt(tx.amountOut),
    timestamp: Number.parseInt(tx.timestamp),
  }))
}

export const getUserSwapEvents = async (
  page: number,
  size: number,
  address: Address,
) => getSwapEvents(page, size, toLowerCaseAddress(address))

export const getSwapEventByTxnHash = async (
  page: number,
  size: number,
  hash: Hex,
) => getSwapEvents(page, size, undefined, hash)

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
export const getGeneralAnalytics = async () => {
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

export const getUsersStats = async (interval: TimeUnit) => {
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
export const getTransactionsStats = async (interval: TimeUnit) => {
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

export const getTokenVolumeStats = async (interval: TimeUnit) => {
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
export const getHolders = async () => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.holders.get()

  if (error) {
    throw new Error('Wrong  response')
  }

  return data
}

export const getConvertTxn = async () => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.convert.txn.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getConvertVolume = async (interval: TimeUnit) => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.convert.volume.get({
      $query: { interval },
    })

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getClaimVolume = async (interval: TimeUnit) => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.claim.volume.get({
      $query: { interval },
    })

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getClaimTxn = async () => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.claim.txn.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

export const getHoldingStats = async () => {
  const { data, error } =
    await indexerClient.indexer.analytics.oogabucks.general.get()

  if (error) {
    throw new Error('Wrong response')
  }

  return data
}

// OogaBucks analytics requests end
