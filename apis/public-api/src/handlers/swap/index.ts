import { Elysia, t } from '@oogabooga/core/elysia'
import { SwapService } from '@oogabooga/router'
import { RouteStatus } from 'sushi/tines'

import { globalConfigs } from '@oogabooga/config-manager'
import { isSameAddress, toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET } from 'sushi/config'
import { zeroAddress } from 'viem'
import { CHAIN_ID, EXECUTOR_ADDRESS, NODE_ENV, ROUTER_ADDRESS } from '~/config'
import { routerProvider } from '~/providers'
import { swapQuery, swapResponse } from './schema'

const app = new Elysia({
  prefix: '/swap',
  detail: {
    tags: ['Swap API'],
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
        const tokenIn = await routerProvider.extractorClient.getToken(
          query.tokenIn,
        )
        const tokenOut = await routerProvider.extractorClient.getToken(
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

        const isTradingCompetition =
          query.to &&
          globalConfigs[NODE_ENV].tradingCompetitionContractDomain.chain.id ===
            CHAIN_ID &&
          isSameAddress(
            query.to,
            globalConfigs[NODE_ENV].tradingCompetitionContractDomain.contract,
          )
        if (isTradingCompetition) {
          const allowedTokenAddresses = [
            zeroAddress,
            ...BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET[
              CHAIN_ID
            ].map(({ address }) => address),
          ]
          if (
            !allowedTokenAddresses.find(
              (address) =>
                toLowerCaseAddress(address) ===
                toLowerCaseAddress(tokenOut.address),
            )
          ) {
            return error(
              422,
              `Token is not supported due to Trade-A-Thon period ${tokenIn === undefined ? query.tokenIn : query.tokenOut}`,
            )
          }
        }

        const swapInfo = await SwapService.swap({
          chainId: CHAIN_ID,
          routerProvider: routerProvider,
          tokenIn: tokenIn,
          tokenOut: tokenOut,
          amountIn: amount,
          routerAddress: ROUTER_ADDRESS,
          executorAddress: EXECUTOR_ADDRESS,
          maxSlippage: query.slippage ?? 0.02,
          referralCode: 2,
          to: query.to,
          liquidityProviders: query.liquiditySources,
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
      query: swapQuery,
      detail: {
        summary: 'Swap tokens',
        description:
          'Gets a quote for a swap between two tokens given an amount.<br>\
          <ul>\
           <li> If a `to` address is provided, the swap execution data will be included in the response to be used to build the calldata to be executed on-chain.</li>\
           <li> Make sure to not tamper with the arguments provided in the response as it can lead to loss of funds.</li>\
           <li> Only possible to trade whitelisted tokens specified on the `/tokens` endpoint. Permissionless trading is coming soon.</li>\
           <li> Native token (BERA) is specified as zero address (`0x0000000000000000000000000000000000000000`)</li>',
      },
      response: {
        200: swapResponse,
        422: t.String(),
      },
    },
  )

export default app
