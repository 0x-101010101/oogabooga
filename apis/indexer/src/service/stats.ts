import { logger, safeReliableTry } from '@oogabooga/utils'
import BigNumber from 'bignumber.js'
import { WETH_ADDRESS } from 'sushi'
import type { Address } from 'viem'
import { CHAIN_ID } from '../config.ts'
import { fetchOBSwapEvents, fetchRouteEvents } from '../subgraph-client.ts'
import type { Route, Stats, TokenInfo } from '../types.ts'
import { isNative } from '../utils.ts'
import { getIntegrations } from './extractor.ts'
import { getPrices } from './router.ts'
import { getTokens } from './tokens.ts'

let totalSynchronizedRouteEvents = 0
let totalSynchronizedOBEvents = 0
export const stats: Stats = {
  totalVolume: 0,
  integrations: 0,
  uniqueUsers: new Set<Address>(),
}

export const syncStats = async () => {
  let routeEvents: Route[]
  const [tokens, prices, integrations] = await Promise.all([
    getTokens(),
    getPrices(),
    getIntegrations(),
  ])

  stats.integrations = Number(integrations)

  do {
    routeEvents = await fetchRouteEvents(1000, totalSynchronizedRouteEvents)
    logger.info(`Synchronized ${routeEvents.length} router events`)
    for (const routeEvent of routeEvents) {
      stats.uniqueUsers.add(routeEvent.from.toLowerCase() as Address)
      const volumeForRoute = extractVolumeFromEvent(tokens, prices, routeEvent)
      if (volumeForRoute) {
        stats.totalVolume += volumeForRoute
      }
    }
    totalSynchronizedRouteEvents += routeEvents.length
  } while (routeEvents.length)

  do {
    routeEvents = await fetchOBSwapEvents(1000, totalSynchronizedOBEvents)
    logger.info(`Synchronized ${routeEvents.length} OB router events`)
    for (const routeEvent of routeEvents) {
      stats.uniqueUsers.add(routeEvent.from.toLowerCase() as Address)
      const volumeForRoute = extractVolumeFromEvent(tokens, prices, routeEvent)
      if (volumeForRoute) {
        stats.totalVolume += volumeForRoute
      }
    }
    totalSynchronizedOBEvents += routeEvents.length
  } while (routeEvents.length)
}

const extractVolumeFromEvent = (
  tokenInfo: TokenInfo[],
  prices: Record<Address, number>,
  routeEvent: Route,
) => {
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

const getTokenVolume = (
  tokenInfo: TokenInfo[],
  prices: Record<Address, number>,
  tokenAddress: Address,
  tokenAmount: bigint,
) => {
  let tokenInInfo = tokenInfo.find(
    (ti) => ti.address.toLowerCase() === tokenAddress.toLowerCase(),
  )

  if (isNative(tokenAddress)) {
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

export const runSync = async (
  retryStrategy: {
    times?: number | undefined
    delay?: number | null | undefined
    backoff?: ((count: number) => number) | undefined
  } = {},
) => {
  logger.info('Sync started')
  const [err] = await safeReliableTry(syncStats, retryStrategy)
  if (err) {
    logger.error('Error running sync', err)
  }
  logger.info('Sync finished')
}

export const resetSyncStats = () => {
  totalSynchronizedRouteEvents = 0
  totalSynchronizedOBEvents = 0
  stats.totalVolume = 0
  stats.integrations = 0
  stats.uniqueUsers = new Set<Address>()
}
