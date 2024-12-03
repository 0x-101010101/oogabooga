import { isNativeAddress, toLowerCaseAddress } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import {
  obRouterStats,
  routerStats,
} from '@oogabooga/database/src/schema/analytics-schema'
import type { Currency } from '@oogabooga/router-api/src/handlers/price/schema'
import type { RouterAPI } from '@oogabooga/router-api/src/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/src/types'
import { BigNumber } from 'bignumber.js'
import { and, count, countDistinct, desc, eq, gt, sql, sum } from 'drizzle-orm'
import { union, unionAll } from 'drizzle-orm/pg-core'
import { isNotNull } from 'drizzle-orm/sql'
import { WETH_ADDRESS } from 'sushi'
import type { Address, Hex } from 'viem'
import {
  CHAIN_ID,
  ROUTER_URL,
  TOKENS_URL,
  VOLUME_ANALYTICS_START_TIME,
} from '../config'
import { analyticsDb } from '../db'
import type { TimeUnit } from '../types'
import { combinedEventsSchema } from '../utils'
import { getDateBucket } from './helper'

const getCombinedUsers = () =>
  analyticsDb.$with('combinedUsers').as(
    union(
      analyticsDb
        .select({
          userAddress: routerStats.from,
          timestamp: routerStats.timestamp,
        })
        .from(routerStats),
      analyticsDb
        .select({
          userAddress: obRouterStats.sender,
          timestamp: obRouterStats.timestamp,
        })
        .from(obRouterStats),
    ),
  )

export const getTotalPositiveSlippageOfKnownTokens = async () => {
  const results = await analyticsDb
    .select({
      total: sum(obRouterStats.slippage),
      token: obRouterStats.outputToken,
    })
    .from(obRouterStats)
    .where(gt(obRouterStats.slippage, '0'))
    .groupBy(obRouterStats.outputToken)

  const tokenPrices = await getTokenPrices()
  if (!tokenPrices) {
    return
  }

  return _.sum(
    results.map(
      (result) =>
        getTokenWithPrice(tokenPrices, result.token!, BigInt(result.total!)) ??
        0,
    ),
  )
}

export const getTotalVolumeOfKnownTokens = async () => {
  const results = await analyticsDb
    .select({
      total: sum(obRouterStats.amountOut),
      token: obRouterStats.outputToken,
    })
    .from(obRouterStats)
    .groupBy(obRouterStats.outputToken)

  const tokenPrices = await getTokenPrices()
  if (!tokenPrices) {
    return
  }

  return _.sum(
    results.map(
      (result) =>
        getTokenWithPrice(tokenPrices, result.token!, BigInt(result.total!)) ??
        0,
    ),
  )
}

const getCombinedTokens = () =>
  analyticsDb.$with('combinedTokenVolumes').as(
    unionAll(
      analyticsDb
        .select({
          tokenOut: routerStats.tokenOut,
          volume: routerStats.amountOut,
          timestamp: routerStats.timestamp,
        })
        .from(routerStats),
      analyticsDb
        .select({
          tokenOut: obRouterStats.outputToken,
          volume: obRouterStats.amountOut,
          timestamp: obRouterStats.timestamp,
        })
        .from(obRouterStats),
    ),
  )

const getCombinedSwaps = () =>
  analyticsDb.$with('combinedSwaps').as(
    unionAll(
      analyticsDb
        .select({
          timestamp: routerStats.timestamp,
          sender: routerStats.from,
          inputToken: routerStats.tokenIn,
          outputToken: routerStats.tokenOut,
          amountOut: routerStats.amountOut,
          inputAmount: routerStats.amountIn,
          txHash: routerStats.transactionHash,
          blockNumber: routerStats.blockNumber,
        })
        .from(routerStats),
      analyticsDb
        .select({
          timestamp: obRouterStats.timestamp,
          sender: obRouterStats.sender,
          inputToken: obRouterStats.inputToken,
          outputToken: obRouterStats.outputToken,
          amountOut: obRouterStats.amountOut,
          inputAmount: obRouterStats.inputAmount,
          txHash: obRouterStats.transactionHash,
          blockNumber: obRouterStats.blockNumber,
        })
        .from(obRouterStats),
    ),
  )

const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)
const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKENS_URL)

const inMemoryCache: {
  tokenList: Awaited<
    ReturnType<(typeof tokenListAPIClient)['token-list']['tokens']['get']>
  >['data']
} = {
  tokenList: null,
}

const getTokenList = async () => {
  if (!inMemoryCache.tokenList) {
    const { data, error } = await tokenListAPIClient['token-list'].tokens.get()

    if (error) {
      logger.error('Error encountered while fetching token list', error)
      return null
    }

    inMemoryCache.tokenList = data
  }

  return inMemoryCache.tokenList
}

export const getTransactionHistory = async (
  page: number,
  size: number,
  hash?: Hex,
  address?: Address,
) => {
  const combinedSwaps = getCombinedSwaps()

  const result = await analyticsDb
    .with(combinedSwaps)
    .select()
    .from(combinedSwaps)
    .limit(size)
    .offset(page * size)
    .where(
      and(
        isNotNull(combinedSwaps.sender),
        isNotNull(combinedSwaps.amountOut),
        isNotNull(combinedSwaps.inputAmount),
        isNotNull(combinedSwaps.inputToken),
        isNotNull(combinedSwaps.outputToken),
        hash ? eq(combinedSwaps.txHash, hash) : undefined,
        address ? eq(combinedSwaps.sender, address) : undefined,
      ),
    )
    .orderBy(desc(combinedSwaps.blockNumber))
    .execute()

  const parseResult = combinedEventsSchema.safeParse(result) // This is necessary because https://github.com/drizzle-team/drizzle-orm/issues/2956
  if (!parseResult.success) {
    logger.warning('Failed to parse transaction history', parseResult.error)

    return []
  }

  return parseResult.data.map((transaction) => ({
    ...transaction,
    txHash: transaction.txHash as Hex,
    amountOut: transaction.amountOut?.toString(),
    inputAmount: transaction.inputAmount?.toString(),
  }))
}

export const getTotalTransactions = (interval: TimeUnit) => {
  const combinedUsers = getCombinedUsers()
  const dateBucketSql = getDateBucket(interval, combinedUsers.timestamp)

  const query = analyticsDb
    .with(combinedUsers)
    .select({
      dateBucket: dateBucketSql,
      totalTransactions: count(combinedUsers.userAddress),
    })
    .from(combinedUsers)
    .groupBy(dateBucketSql)
    .orderBy(dateBucketSql)

  return query.execute()
}

export const getTokenPrices = async () => {
  const [{ data: prices, error: pricesError }, tokenList] = await Promise.all([
    routerAPIClient.route.price.v1[CHAIN_ID]!.get({
      $query: {
        currency: 'USD',
        oldPrices: false,
      },
    }),
    getTokenList(),
  ])

  if (pricesError) {
    logger.error('Error encountered while fetching prices', pricesError)
    return null
  }

  if (!tokenList) {
    logger.error('Token list is empty')
    return null
  }

  const tokenPrices = new Map<Address, { price: number; decimals: number }>()
  for (const token of tokenList) {
    const addr = token.address.toLowerCase() as Address
    const price = prices[addr]
    if (price) {
      tokenPrices.set(addr, { price, decimals: token.decimals })
    }
  }
  return tokenPrices
}

export const getTokenWithPrice = (
  tokenPrices: Map<Address, { price: number; decimals: number }>,
  token: Address,
  amount: bigint,
) => {
  const tokenPrice = tokenPrices.get(token)
  const wethPrice = tokenPrices.get(toLowerCaseAddress(WETH_ADDRESS[CHAIN_ID]))
  if (!tokenPrice || !wethPrice) {
    return
  }

  return new BigNumber(
    isNativeAddress(token) ? wethPrice.price : tokenPrice.price,
  )
    .multipliedBy(new BigNumber(amount.toString()))
    .dividedBy(10 ** tokenPrice.decimals)
    .toNumber()
}

export const getTotalVolumeByToken = async (
  interval: TimeUnit,
  currency: Currency,
) => {
  const combinedTokenVolumes = getCombinedTokens()
  const dateBucketSql = getDateBucket(interval, combinedTokenVolumes.timestamp)
  const query = analyticsDb
    .with(combinedTokenVolumes)
    .select({
      dateBucket: dateBucketSql,
      token: combinedTokenVolumes.tokenOut,
      totalVolume: sum(combinedTokenVolumes.volume),
    })
    .from(combinedTokenVolumes)
    .where(
      sql`${combinedTokenVolumes.timestamp} >= ${VOLUME_ANALYTICS_START_TIME}`,
    )
    .groupBy(dateBucketSql, combinedTokenVolumes.tokenOut)
    .orderBy(dateBucketSql, combinedTokenVolumes.tokenOut)

  const [{ data: prices, error: pricesError }, tokenList, queryResults] =
    await Promise.all([
      routerAPIClient.route.price.v1[CHAIN_ID]!.get({
        $query: {
          currency: currency,
          oldPrices: false,
        },
      }),
      getTokenList(),
      query.execute(),
    ])

  if (pricesError) {
    logger.error('Error encountered while fetching prices', pricesError)
    return null
  }

  if (!tokenList) {
    logger.error('Token list is empty')
    return null
  }

  return queryResults
    .map((entry) => {
      const token = tokenList.find(
        (t) => t.address.toLowerCase() === entry.token,
      )

      if (!entry.token || entry.totalVolume === null || !token) {
        return null
      }

      return {
        token: entry.token,
        dateBucket: entry.dateBucket,
        totalVolume: new BigNumber(
          isNativeAddress(entry.token)
            ? prices[toLowerCaseAddress(WETH_ADDRESS[CHAIN_ID])]
            : prices[entry.token],
        )
          .multipliedBy(new BigNumber(entry.totalVolume))
          .dividedBy(10 ** token.decimals),
      }
    })
    .filter((e) => !!e)
}

export const getTotalUsers = async (interval: TimeUnit) => {
  const combinedUsers = getCombinedUsers()
  const dateBucketSql = getDateBucket(interval, combinedUsers.timestamp)

  const query = analyticsDb
    .with(combinedUsers)
    .select({
      dateBucket: dateBucketSql,
      totalUsers: countDistinct(combinedUsers.userAddress),
    })
    .from(combinedUsers)
    .groupBy(dateBucketSql)
    .orderBy(desc(dateBucketSql))

  return query.execute()
}

export const getNewUsers = (interval: TimeUnit) => {
  const combinedUsers = getCombinedUsers()

  const dateBucketSql = getDateBucket(interval, combinedUsers.timestamp)

  const firstActivity = analyticsDb.$with('firstActivity').as(
    analyticsDb
      .select({
        userAddress: combinedUsers.userAddress,
        firstActiveDate: sql<Date>`MIN(${dateBucketSql})`.as('firstActiveDate'),
      })
      .from(combinedUsers)
      .groupBy(combinedUsers.userAddress),
  )

  const query = analyticsDb
    .with(combinedUsers, firstActivity)
    .select({
      dateBucket: firstActivity.firstActiveDate,
      newUsers: count(firstActivity.userAddress),
    })
    .from(firstActivity)
    .groupBy(firstActivity.firstActiveDate)
    .orderBy(firstActivity.firstActiveDate)

  return query.execute()
}

export const getReturningUsers = (interval: TimeUnit) => {
  const combinedUsers = getCombinedUsers()
  const dateBucketSql = getDateBucket(interval, combinedUsers.timestamp)

  const userActivity = analyticsDb.$with('userActivity').as(
    analyticsDb
      .select({
        userAddress: combinedUsers.userAddress,
        activityDate: dateBucketSql.as('activityDate'),
        activityNumber:
          sql`ROW_NUMBER() OVER (PARTITION BY ${combinedUsers.userAddress} ORDER BY ${dateBucketSql})`.as(
            'activityNumber',
          ),
      })
      .from(combinedUsers)
      .groupBy(combinedUsers.userAddress, dateBucketSql),
  )

  const query = analyticsDb
    .with(combinedUsers, userActivity)
    .select({
      dateBucket: userActivity.activityDate,
      returningUsers: countDistinct(userActivity.userAddress),
    })
    .from(userActivity)
    .where(gt(userActivity.activityNumber, 1))
    .groupBy(userActivity.activityDate)
    .orderBy(userActivity.activityDate)

  return query.execute()
}

export const getLandingPageStats = async (currency: Currency) => {
  const combinedUsers = getCombinedUsers()
  const userQuery = analyticsDb
    .with(combinedUsers)
    .select({
      totalUsers: countDistinct(combinedUsers.userAddress),
    })
    .from(combinedUsers)

  const combinedTokenVolumes = getCombinedTokens()
  const volumeQuery = analyticsDb
    .with(combinedTokenVolumes)
    .select({
      token: combinedTokenVolumes.tokenOut,
      totalVolume: sum(combinedTokenVolumes.volume),
    })
    .from(combinedTokenVolumes)
    .groupBy(combinedTokenVolumes.tokenOut)

  const [
    tokenList,
    { data: prices, error: pricesError },
    [{ totalUsers }],
    volumeStats,
  ] = await Promise.all([
    getTokenList(),
    routerAPIClient.route.price.v1[CHAIN_ID]!.get({
      $query: {
        currency: currency,
        oldPrices: false,
      },
    }),
    userQuery.execute(),
    volumeQuery.execute(),
  ])

  if (pricesError) {
    logger.error('Error encountered while fetching prices', pricesError)
    return null
  }

  if (!tokenList) {
    logger.error('Token list is empty')
    return null
  }

  const currencyVolumeStats = volumeStats
    .map((entry) => {
      const token = tokenList.find(
        (t) => t.address.toLowerCase() === entry.token,
      )
      if (!entry.token || !token || entry.totalVolume === null) {
        return null
      }
      const tokenAddress = entry.token as Address

      const price = isNativeAddress(tokenAddress)
        ? prices[toLowerCaseAddress(WETH_ADDRESS[CHAIN_ID])]
        : prices[tokenAddress] || 0

      if (!price) {
        return null
      }

      return {
        ...entry,
        totalVolume: new BigNumber(price)
          .multipliedBy(new BigNumber(entry.totalVolume))
          .dividedBy(10 ** token.decimals),
      }
    })
    .filter((e) => !!e)

  return {
    totalUsers,
    ...currencyVolumeStats.reduce(
      (agg, entry) => ({
        totalVolume: agg.totalVolume.plus(new BigNumber(entry.totalVolume)),
      }),
      { totalVolume: new BigNumber(0) },
    ),
  }
}

export const getGeneralStats = async (currency: Currency) => {
  const combinedUsers = getCombinedUsers()
  const combinedTokenVolumes = getCombinedTokens()

  const twentyFourHoursAgo = sql`CURRENT_TIMESTAMP - INTERVAL '24 HOURS'`

  const query = analyticsDb
    .with(combinedUsers)
    .select({
      totalUsers: countDistinct(combinedUsers.userAddress),
      totalTransactions: count(combinedUsers.userAddress),
      last24hUsers: countDistinct(
        sql`CASE WHEN to_timestamp(${combinedUsers.timestamp}) >= ${twentyFourHoursAgo} THEN ${combinedUsers.userAddress} END`,
      ),
      last24hTransactions: count(
        sql`CASE WHEN to_timestamp(${combinedUsers.timestamp}) >= ${twentyFourHoursAgo} THEN ${combinedUsers.userAddress} END`,
      ),
    })
    .from(combinedUsers)

  const volumeQuery = analyticsDb
    .with(combinedTokenVolumes)
    .select({
      token: combinedTokenVolumes.tokenOut,
      totalVolume: sum(combinedTokenVolumes.volume),
      last24hVolume: sum(
        sql`CASE WHEN to_timestamp(${combinedTokenVolumes.timestamp}) >= ${twentyFourHoursAgo} THEN ${combinedTokenVolumes.volume} ELSE 0 END`,
      ),
    })
    .from(combinedTokenVolumes)
    .where(
      sql`${combinedTokenVolumes.timestamp} >= ${VOLUME_ANALYTICS_START_TIME}`,
    )
    .groupBy(combinedTokenVolumes.tokenOut)

  const tokenList = await getTokenList()
  const { data: prices, error: pricesError } =
    await routerAPIClient.route.price.v1[CHAIN_ID]!.get({
      $query: {
        currency: currency,
        oldPrices: false,
      },
    })

  const generalStats = await query.execute()
  const volumeStats = await volumeQuery.execute()

  if (pricesError) {
    logger.error('Error encountered while fetching prices', pricesError)
    return null
  }

  if (!tokenList) {
    logger.error('Token list is empty')
    return null
  }

  const currencyVolumeStats = volumeStats
    .map((entry) => {
      const token = tokenList.find(
        (t) => t.address.toLowerCase() === entry.token,
      )
      if (
        !entry.token ||
        !token ||
        entry.totalVolume === null ||
        entry.last24hVolume === null
      ) {
        return null
      }
      const tokenAddress = entry.token as Address

      const price = isNativeAddress(tokenAddress)
        ? prices[toLowerCaseAddress(WETH_ADDRESS[CHAIN_ID])]
        : prices[tokenAddress] || 0

      if (!price) {
        return null
      }

      return {
        ...entry,
        totalVolume: new BigNumber(price)
          .multipliedBy(new BigNumber(entry.totalVolume))
          .dividedBy(10 ** token.decimals),
        last24hVolume: new BigNumber(price)
          .multipliedBy(new BigNumber(entry.last24hVolume))
          .dividedBy(10 ** token.decimals),
      }
    })
    .filter((e) => !!e)

  return {
    ...generalStats[0],
    ...currencyVolumeStats.reduce(
      (agg, entry) => ({
        totalVolume: agg.totalVolume.plus(new BigNumber(entry.totalVolume)),
        last24hVolume: agg.last24hVolume.plus(
          new BigNumber(entry.last24hVolume),
        ),
      }),
      { totalVolume: new BigNumber(0), last24hVolume: new BigNumber(0) },
    ),
    totalVolumesByToken: currencyVolumeStats,
  }
}
