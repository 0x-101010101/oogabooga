import {
  safeErrorStr,
  safeResult,
  safeTimeoutPromise,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { RouteStatus } from '@oogabooga/graph/tines'
import type { Address } from 'viem'
import type {
  ExtractorAPIClient,
  PublicAPIClient,
  RouterAPIClient,
} from './config'
import { PUBLIC_API_KEY } from './config'

export async function internalRouterSwapQuery(
  router: RouterAPIClient,
  {
    tokenIn,
    tokenOut,
    amount,
    to,
    maxSlippage,
    liquidityProviders,
    isProd,
    chainId,
  }: {
    tokenIn: Address
    tokenOut: Address
    amount: bigint
    to: Address
    maxSlippage: number
    liquidityProviders: LiquidityProviders
    isProd: boolean
    chainId: string
  },
) {
  const [err, swapQuery] = await safeTimeoutPromise(
    router.route.swap.v1.get({
      query: {
        tokenIn,
        tokenOut,
        amount,
        to,
        maxSlippage,
        liquidityProviders,
      },
    }),
    10000,
  )

  if (err) {
    const res =
      '[swap-checker]: Swap request timed out failure on internal router'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      to,
    })
    return safeErrorStr(res)
  }

  if (!swapQuery.data) {
    const res = 'Swap request failure'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      to,
    })
    return safeErrorStr(res)
  }

  const tradeData = swapQuery.data

  if (tradeData.status === RouteStatus.NoWay) {
    const res = `🚫 [${isProd ? 'PROD' : 'DEV'}] ${chainId} No way ${amount} ${tokenIn} -> ${tokenOut} ${liquidityProviders}`
    logger.info(res)
    return safeErrorStr(res)
  }

  if (!tradeData.hasExecutionArgs) {
    logger.error('Unexpected no execution args', tradeData)
    return safeErrorStr(`Unexpected no execution args ${tradeData}`)
  }

  return safeResult({
    ...tradeData,
    liquidityProviders: new Set(tradeData.route.map((x) => x.liquidityProvider))
      .values()
      .toArray() as LiquidityProviders,
  })
}

export async function extractorInsightsQuery(
  extractor: ExtractorAPIClient,
  routedPools: Address[],
  liquidityProviders: LiquidityProviders,
) {
  const [err, insightsQuery] = await safeTry(
    extractor['provider-insights'].get({
      query: { providers: liquidityProviders },
    }),
  )

  if (err) {
    const res = `[swap-checker]: Failed to fetch insights for ${liquidityProviders}`
    logger.error(res, err)
    return safeErrorStr(res)
  }

  if (!insightsQuery.data) {
    const res = 'Extractor Insights request failure'
    logger.error(res)
    return safeErrorStr(res)
  }

  // TO-DO filter pools faster
  const filteredInsights = Object.values(insightsQuery.data)
    .flat()
    .filter((p) => routedPools.includes(p.pool.address))

  return safeResult(filteredInsights)
}

export async function publicRouterSwapQuery(
  publicRouter: PublicAPIClient,
  {
    tokenIn,
    tokenOut,
    amount,
    to,
    maxSlippage,
    liquidityProviders,
    isProd,
    chainId,
  }: {
    tokenIn: Address
    tokenOut: Address
    amount: bigint
    to: Address
    maxSlippage: number
    liquidityProviders: LiquidityProviders
    isProd: boolean
    chainId: string
  },
) {
  const [err, result] = await safeTimeoutPromise(
    publicRouter.v1.swap.get({
      query: {
        tokenIn,
        tokenOut,
        amount,
        to,
        slippage: maxSlippage,
        liquiditySources: liquidityProviders,
      },
      headers: {
        Authorization: `Bearer ${PUBLIC_API_KEY}`,
      },
    }),
    10000,
  )

  if (err) {
    const res = '[swap-checker]: Swap request timed out failure public router'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      to,
    })
    return safeErrorStr(res)
  }

  if (!result.data) {
    const res = 'Swap request failure'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      to,
    })
    return safeErrorStr(res)
  }

  const tradeData = result.data

  if (tradeData.status === RouteStatus.NoWay) {
    const res = `🚫 [${isProd ? 'PROD' : 'DEV'}] ${chainId} No way ${amount} ${tokenIn} -> ${tokenOut} ${liquidityProviders}`
    logger.info(res)
    return safeErrorStr(res)
  }

  if (!tradeData.hasExecutionParams) {
    logger.error('Unexpected no execution args', tradeData)
    return safeErrorStr(`Unexpected no execution args ${tradeData}`)
  }

  return safeResult({
    ...tradeData,
    gasSpent: tradeData.gas,
    routerArgs: { ...tradeData.routerParams, txdata: tradeData.tx.data },
    liquidityProviders: new Set(tradeData.route.map((x) => x.liquiditySource))
      .values()
      .toArray() as LiquidityProviders,
  })
}

export async function publicRouterPriceQuery(publicRouter: PublicAPIClient) {
  const [err, result] = await safeTimeoutPromise(
    publicRouter.v1.prices.get({ query: {} }),
    10000,
  )

  if (err) {
    const res = '[price-checker]: Price request timed out failure public router'
    logger.warning(res)
    return safeErrorStr(res)
  }

  if (!result.data) {
    const res = 'Price request failure'
    logger.warning(res)
    return safeErrorStr(res)
  }

  return safeResult(new Map(result.data.map((d) => [d.address, d.price])))
}

export async function internalRouterPriceQuery(router: RouterAPIClient) {
  const [err, result] = await safeTimeoutPromise(
    router.route.price.v1.get({ query: {} }),
    10000,
  )

  if (err) {
    const res =
      '[price-checker]: Price request timed out failure internal router'
    logger.warning(res)
    return safeErrorStr(res)
  }

  if (!result.data) {
    const res = 'Price request failure'
    logger.warning(res)
    return safeErrorStr(res)
  }

  return safeResult(new Map(Object.entries(result.data)))
}
