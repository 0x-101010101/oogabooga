import { edenTreaty } from '@elysiajs/eden'
import { createDb } from '@oogabooga/database'
import {
  routeEventsProcessingStats,
  routeEventsTradedTokenUnique,
  routeEventsUserUnique,
} from '@oogabooga/database/src/schema'
import type {
  RouteEventsTradedTokenInsert,
  RouteEventsUserInsert,
} from '@oogabooga/database/src/types'
import type { RouterAPI } from '@oogabooga/router-api/src/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/src/types'
import { isNativeAddress, logger } from '@oogabooga/utils'
import BigNumber from 'bignumber.js'
import { desc } from 'drizzle-orm'
import { type Native, type Token, WETH_ADDRESS } from 'sushi'
import type { Address } from 'viem'
import {
  CHAIN_ID,
  DATABASE_URL,
  ROUTER_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  TOKENS_URL,
} from './config'
import { fetchOBSwapEvents, fetchRouteEvents } from './subgraph-client'
import type { Route } from './types'

logger.init('router-stats', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const getLastStats = async (db: ReturnType<typeof createDb>) => {
  const result = await db
    .select()
    .from(routeEventsProcessingStats)
    .orderBy(desc(routeEventsProcessingStats.createdAt))
    .limit(1)
    .execute()

  return result[0]
}

export const extractVolumeFromEvent = (
  tokenInfo: (Token | Native)[],
  prices: Record<Address, number>,
  routeEvent: Route,
): number | null => {
  const tokenInVolume = getTokenVolume(
    tokenInfo,
    prices,
    routeEvent.tokenIn,
    routeEvent.amountIn,
  )

  if (tokenInVolume) {
    return tokenInVolume
  }

  return getTokenVolume(
    tokenInfo,
    prices,
    routeEvent.tokenOut,
    routeEvent.amountOut,
  )
}

export const getTokenVolume = (
  tokenInfo: (Token | Native)[],
  prices: Record<Address, number>,
  tokenAddress: Address,
  tokenAmount: bigint,
) => {
  let tokenInInfo = tokenInfo.find(
    (ti) => ti.address.toLowerCase() === tokenAddress.toLowerCase(),
  )

  if (isNativeAddress(tokenAddress)) {
    tokenInInfo = tokenInfo.find(
      (ti) => ti.address.toLowerCase() === WETH_ADDRESS[CHAIN_ID].toLowerCase(),
    )
  }

  if (tokenInInfo) {
    const price = prices[tokenInInfo.address]
    if (price) {
      const amountIn = new BigNumber(tokenAmount.toString())
      const exponent = new BigNumber(10).pow(tokenInInfo.decimals)

      return new BigNumber(price)
        .multipliedBy(amountIn)
        .div(exponent)
        .toNumber()
    }
  }

  return null
}

const syncRouteEvents = async () => {
  const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKENS_URL)
  const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)

  const [
    { data: tokens, error: tokensError },
    { data: prices, error: pricesError },
  ] = await Promise.all([
    tokenListAPIClient.index.get({ $query: {} }),
    routerAPIClient.price.v1[CHAIN_ID]!.get({
      $query: {
        currency: 'USD',
        oldPrices: false,
      },
    }),
  ])

  if (tokensError) {
    logger.error('Error while fetching tokens data', tokensError)

    return
  }

  if (pricesError) {
    logger.error('Error while fetching prices data', pricesError)

    return
  }

  const db = createDb(DATABASE_URL)

  const [lastProcessingStats, uniqueUsers, uniqueTradedTokens] =
    await Promise.all([
      getLastStats(db),
      db.select().from(routeEventsUserUnique),
      db.select().from(routeEventsTradedTokenUnique),
    ])

  if (!lastProcessingStats) {
    throw new Error('No previous processing stats found')
  }

  const {
    routerSynchronizedBlocks,
    obRouterSynchronizedBlocks,
    calculatedVolume,
  } = lastProcessingStats
  const uniqueUsersSet = new Set<Address>(uniqueUsers.map((uu) => uu.address))
  const uniqueTokensSet = new Set<Address>(
    uniqueTradedTokens.map((utt) => utt.address),
  )

  let routerEventsProcessedEvents = 0
  let obRouterEventsProcessedEvents = 0
  let routeEventsTemp: Route[] = []
  let volume = Number.parseFloat(calculatedVolume)
  const newTradedTokens: RouteEventsTradedTokenInsert[] = []
  const newUsers: RouteEventsUserInsert[] = []

  do {
    routeEventsTemp = await fetchRouteEvents(
      1000,
      (routerSynchronizedBlocks || 0) + routerEventsProcessedEvents,
    )
    routerEventsProcessedEvents += routeEventsTemp.length

    for (const routeEvent of routeEventsTemp) {
      if (!uniqueUsersSet.has(routeEvent.from)) {
        newUsers.push({
          address: routeEvent.from,
          firstSwapBlock: Number.parseInt(routeEvent.blockNumber.toString()),
        })
      }
      if (!uniqueTokensSet.has(routeEvent.tokenOut)) {
        newTradedTokens.push({
          address: routeEvent.tokenOut,
          firstSwapBlock: Number.parseInt(routeEvent.blockNumber.toString()),
        })
        uniqueTokensSet.add(routeEvent.tokenOut)
      }
      volume += extractVolumeFromEvent(tokens, prices, routeEvent) ?? 0
    }

    logger.info(`Processed ${routeEventsTemp.length} router events`)
  } while (routeEventsTemp.length)

  do {
    routeEventsTemp = await fetchOBSwapEvents(
      1000,
      (obRouterSynchronizedBlocks || 0) + obRouterEventsProcessedEvents,
    )

    obRouterEventsProcessedEvents += routeEventsTemp.length
    for (const routeEvent of routeEventsTemp) {
      if (!uniqueUsersSet.has(routeEvent.from)) {
        newUsers.push({
          address: routeEvent.from,
          firstSwapBlock: Number.parseInt(routeEvent.blockNumber.toString()),
        })
        uniqueUsersSet.add(routeEvent.from)
      }
      if (!uniqueTokensSet.has(routeEvent.tokenOut)) {
        newTradedTokens.push({
          address: routeEvent.tokenOut,
          firstSwapBlock: Number.parseInt(routeEvent.blockNumber.toString()),
        })
        uniqueTokensSet.add(routeEvent.tokenOut)
      }

      volume += extractVolumeFromEvent(tokens, prices, routeEvent) ?? 0
    }
    logger.info(`Processed ${routeEventsTemp.length} OBRouter events`)
  } while (routeEventsTemp.length)

  await db.transaction(async (tx) => {
    await tx.insert(routeEventsProcessingStats).values({
      routerSynchronizedBlocks:
        routerSynchronizedBlocks + routerEventsProcessedEvents,
      obRouterSynchronizedBlocks:
        obRouterSynchronizedBlocks + obRouterEventsProcessedEvents,
      calculatedVolume: volume.toString(),
    })

    if (newUsers.length) {
      await tx.insert(routeEventsUserUnique).values(newUsers)
    }

    if (newTradedTokens.length) {
      await tx.insert(routeEventsTradedTokenUnique).values(newTradedTokens)
    }
  })

  logger.info(
    `Synchronized ${routerEventsProcessedEvents + obRouterEventsProcessedEvents} route events`,
  )
}

syncRouteEvents()
  .then(() => {
    logger.info('Router stats sync finished')
    process.exit(0)
  })
  .catch((e) => {
    logger.error('Error encountered during router stats sync', e)
    process.exit(-1)
  })
