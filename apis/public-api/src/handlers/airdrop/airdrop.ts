import {} from '@oogabooga/core'
import { Elysia, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { AirDropService, AirDropType, } from '@oogabooga/router'
import { RouteStatus } from 'sushi/tines'
import { } from '~/config'
import { routerProvider } from '~/providers'
import { airdropQuery, swapResponse } from './schema'

const app = new Elysia({
  prefix: '/airdrop',
  detail: {
    tags: ['Airdrop API'],
  },
})
  .decorate({
    routerProvider,
  })
  .get(
    '',
    async ({ query, error, routerProvider }) => {
      const amount = query.amount ?? 10n ** 18n

      try {
        const tokens = await Promise.all(
          query.tokens.map((t) => routerProvider.extractorClient.getToken(
            t
          )
        ))

        if (!tokens) {
          return error(422, `Unknown tokens`)
        }

        const airDropInfo = await AirDropService.airdrop({
          chainId,
          airdropType: AirDropType.DISPERSE_TOKEN,
          tokens,
          recipients:query.recipients,
          sender: query.sender,
          amounts: query.amounts,
        })

        if (swapInfo.status === RouteStatus.NoWay) {
          return { status: RouteStatus.NoWay }
        }

        const routeMetadata = {
          status: swapInfo.status,

          tokenFrom: swapInfo.routeMetadata.tokenFrom!,
          tokenTo: swapInfo.routeMetadata.tokenTo!,

          price: swapInfo.routeMetadata.swapPrice!,
          priceImpact: swapInfo.routeMetadata.priceImpact!,

          amountIn: swapInfo.routeMetadata.amountIn,
          amountOutFee: swapInfo.routeMetadata.amountOutFee,
          assumedAmountOut: swapInfo.routeMetadata.assumedAmountOut,

          tokens: swapInfo.routeMetadata.tokens,
          route: swapInfo.routeMetadata.route.map((route) => ({
            ...route,
            liquidityProvider: undefined,
            liquiditySource: route.liquidityProvider,
          })),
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
        logger.error('Unexpected swap issue', e)
        if (e instanceof Error) {
          return error(422, e.message)
        }
        return error(422, 'Unknown error')
      }
    },
    {
      query: airdropQuery,
      detail: {
        summary: 'Airdrop tokens',
      }
      response: {
        200: swapResponse,
        422: t.String(),
      },
    },
  )

export default app
