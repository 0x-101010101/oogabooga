import { swap } from '@oogabooga/router'
import { Elysia, t } from 'elysia'
import { RouteStatus } from 'sushi/tines'

import { CHAIN_ID, EXECUTOR_ADDRESS, ROUTER_ADDRESS } from '~/config'
import { routerProvider } from '~/providers'
import { swapQuery, swapResponse } from './schema'

const app = new Elysia({
  prefix: '/swap',
  detail: {
    tags: ['Swap'],
  },
})
  .decorate({
    routerProvider,
  })
  .get(
    '/',
    async ({ query, error, routerProvider }) => {
      const amount = BigInt(query.amount)

      try {
        const tokenIn = routerProvider.extractorClient.getKnownToken(
          query.tokenIn,
        )
        const tokenOut = routerProvider.extractorClient.getKnownToken(
          query.tokenOut,
        )

        if (!tokenIn || !tokenOut) {
          return error(
            422,
            `Unknown token ${
              tokenIn === undefined ? query.tokenIn : query.tokenOut
            }`,
          )
        }

        const swapInfo = swap({
          chainId: CHAIN_ID,
          routerProvider: routerProvider,
          tokenIn: tokenIn,
          tokenOut: tokenOut,
          amountIn: amount,
          routerAddress: ROUTER_ADDRESS,
          executorAddress: EXECUTOR_ADDRESS,
          maxSlippage: query.slippage,
          referralCode: 2,
          to: query.to,
          liquidityProviders: query.liquiditySources,
        })

        if (swapInfo.status === RouteStatus.NoWay) {
          return { status: RouteStatus.NoWay }
        }

        const routeMetadata = {
          status: swapInfo.status,

          tokens: swapInfo.routeMetadata.tokens,
          tokenFrom: swapInfo.routeMetadata.tokenFrom!,
          tokenTo: swapInfo.routeMetadata.tokenTo!,

          swapPrice: swapInfo.routeMetadata.swapPrice!,
          primaryPrice: swapInfo.routeMetadata.primaryPrice!,
          priceImpact: swapInfo.routeMetadata.priceImpact!,

          amountIn: swapInfo.routeMetadata.amountIn,
          amountOutFee: swapInfo.routeMetadata.amountOutFee.toString(),
          assumedAmountOut: swapInfo.routeMetadata.assumedAmountOut,
          route: swapInfo.routeMetadata.route,
        }

        if (!swapInfo.hasExecutionArgs) {
          return routeMetadata
        }

        return {
          ...routeMetadata,
          tx: {
            to: swapInfo.routerAddr,
            data: swapInfo.routerArgs.txdata,
            value: swapInfo.routerArgs.value?.toString() ?? '0',
          },
          routerAddr: swapInfo.routerAddr,
          routerParams: {
            swapTokenInfo: swapInfo.routerArgs.swapTokenInfo,
            pathDefinition: swapInfo.routerArgs.pathDefinition,
            executor: swapInfo.routerArgs.executor,
            referralCode: swapInfo.routerArgs.referralCode,
            value: swapInfo.routerArgs.value?.toString() ?? '0',
          },
        }
      } catch (e) {
        if (e instanceof Error) {
          return error(422, e.message)
        }
        return error(422, 'Unknown error')
      }
    },
    {
      query: swapQuery,
      detail: {
        summary: 'Swap tokens',
        description: 'Get the calldata for swapping tokens',
      },
      response: {
        200: swapResponse,
        422: t.String(),
      },
    },
  )

export default app
