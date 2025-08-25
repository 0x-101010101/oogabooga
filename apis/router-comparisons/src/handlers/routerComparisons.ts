import { safeTimeoutPromiseAll } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  deserializePoolsBinary,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type MultiRouteOB,
  makeAPIOBObjectFull,
  NativeWrapProvider,
  type PoolCode,
  Router,
} from '@oogabooga/graph'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { RouteStatus, type RPool } from '@oogabooga/graph/tines'
import { workerSwap } from '@oogabooga/router'
import { CHAIN_ID, TO, TRADES } from '../config'
import {
  getAllRoutes,
  getExtractorSnapshot,
  insertRoute,
} from '../sqlite/queries'

const runSwapComparison = async (
  data: Uint8Array,
  timestamp: number,
  newPricing: boolean,
) => {
  const results = TRADES.map((t) =>
    workerSwap({
      chainId: CHAIN_ID,
      deserializedPools: data,
      gasPrice: 1039260,
      amountIn: t.amount,
      routerConfig: {
        blacklistPools: [],
        newPricing: newPricing,
        gasLimit: {
          beforeMargin: 1_850_000,
          hardLimit: 2_000_000,
        },
        gasMargin: 40,
      },
      tokenIn: t.tokenIn,
      tokenOut: t.tokenOut,
      liquidityProviders: Object.values(
        LIQUIDITY_PROVIDERS_BY_CHAIN[CHAIN_ID],
      ).filter((x) => x !== 'WooFi'),
    }),
  )

  results.forEach((result, i) => {
    const route = {
      ...result.route,
      legs: JSON.parse(result.route.legs),
    } as MultiRouteOB

    const { pools } = deserializePoolsBinary(data)
    const poolsWithNativeProvider = pools.concat(
      new NativeWrapProvider(CHAIN_ID).getCurrentPoolList(),
    )
    const poolCodesMap = new Map<string, PoolCode<RPool>>(
      poolsWithNativeProvider.map((pool) => [pool.pool.uniqueID(), pool]),
    )

    const final = makeAPIOBObjectFull(
      route,
      result.bestCompetitorAmountOut,
      result.competitors,
      Router.routeProcessorOBParams({
        poolCodesMap,
        route,
        fromToken: TRADES[i].tokenIn,
        toToken: TRADES[i].tokenOut,
        to: TO,
        executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
        maxSlippage: 0.001,
        referralCode: 0,
        competitors: result.competitors,
        routerConfig: {
          blacklistPools: [],
          gasMargin: 40,
          newPricing: false,
        },
      }),
      OB_ROUTER_ADDRESS[CHAIN_ID],
    )

    if (final.status !== RouteStatus.NoWay) {
      insertRoute({
        newPricing,
        status: final.status,
        timestamp,
        swapTokenInfo: final.routerArgs.swapTokenInfo,
      })
    }
  })
}
export const routerComparisons = new Elysia()
  .post('/add-comparisons', async ({ status }) => {
    const { data, timestamp } = await getExtractorSnapshot()

    const [error, _] = await safeTimeoutPromiseAll(
      [
        runSwapComparison(data, timestamp, false),
        runSwapComparison(data, timestamp, true),
      ],
      5000,
    )

    if (error) {
      logger.error('[Router Comparisons API]: ', error)
      return status(400, error)
    }
    return 'OK'
  })
  .get('/router-comparison', async () => {
    return getAllRoutes()
  })
