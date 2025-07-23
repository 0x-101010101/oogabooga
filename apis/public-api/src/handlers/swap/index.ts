import { Elysia, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import {
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type LiquidityProviders,
} from '@oogabooga/graph'
import { RouteStatus } from '@oogabooga/graph/tines'
import { SwapService } from '@oogabooga/router'
import type { Hex } from 'viem'
import {
  ALL_TOKENS_AS_BASE,
  CHAIN_ID,
  COMPETITOR_FEE_ENABLED,
  DEFAULT_BLACKLIST_POOLS,
  ENABLE_CACHE,
  ENABLE_WORKERS,
  EXECUTOR_ADDRESS,
  IS_PROD,
  OB_FLOW,
  ROUTER_ADDRESS,
  redis,
} from '../../config'
import { extractorClient, workerPool } from '../../providers'
import { swapQuery, swapResponse } from './schema'

const app = new Elysia({
  prefix: '/swap',
  detail: {
    tags: ['Swap API'],
  },
})
  .decorate({
    extractorClient,
    swapService: new SwapService(
      extractorClient,
      workerPool,
      redis,
      ENABLE_CACHE,
      IS_PROD,
      ENABLE_WORKERS,
    ),
  })
  .get(
    '',
    async ({ query, error, extractorClient, swapService, set }) => {
      const amount = query.amount ?? 10n ** 18n
      set.headers['cache-control'] = 'no-cache'

      const availableProviders = Object.values(
        LIQUIDITY_PROVIDERS_BY_CHAIN[CHAIN_ID],
      ) as LiquidityProviders

      const liquidityProviders: LiquidityProviders = _.unique(
        _.diff(
          query.liquiditySources ?? availableProviders,
          query.liquiditySourcesBlacklist ?? [],
        ),
      ) as LiquidityProviders

      try {
        const tokenIn = await extractorClient.getToken(query.tokenIn)
        const tokenOut = await extractorClient.getToken(query.tokenOut)

        if (!tokenIn || !tokenOut) {
          return error(
            422,
            `Unknown token ${
              tokenIn === undefined ? query.tokenIn : query.tokenOut
            }`,
          )
        }

        const blockNumber = extractorClient.lastProcessedBlock
        const gasPrice = extractorClient.currentGasPrice

        if (blockNumber === undefined || gasPrice === undefined) {
          return error(422, 'Router not initialized')
        }

        const swapInfo = await swapService.swap({
          tokenIn: tokenIn,
          tokenOut: tokenOut,
          amountIn: amount,
          routerAddress: ROUTER_ADDRESS,
          executorAddress: EXECUTOR_ADDRESS,
          maxSlippage: query.slippage ?? 0.02,
          referralCode: query.referralCode ?? 2,
          to: query.to,
          liquidityProviders,
          gasPrice,
          poolBlacklist: DEFAULT_BLACKLIST_POOLS.concat(
            query.poolBlacklist ?? [],
          ),
          config: {
            useAllTokenAsBase: ALL_TOKENS_AS_BASE,
            enableCompetitorFee: COMPETITOR_FEE_ENABLED,
            obFlow: OB_FLOW,
          },
        })

        if (swapInfo.status === RouteStatus.NoWay) {
          return {
            status: RouteStatus.NoWay,
            blockNumber,
          }
        }

        const routeMetadata = {
          status: swapInfo.status,
          blockNumber,
          gasPrice,

          tokenFrom: swapInfo.routeMetadata.tokenFrom!,
          tokenTo: swapInfo.routeMetadata.tokenTo!,

          price: swapInfo.routeMetadata.swapPrice!,
          priceImpact: swapInfo.routeMetadata.priceImpact!,
          gas: swapInfo.routeMetadata.gasSpent,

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
          return { ...routeMetadata, hasExecutionParams: false }
        }

        return {
          ...routeMetadata,
          hasExecutionParams: true,
          tx: {
            to: swapInfo.routerAddr,
            data: swapInfo.routerArgs.txdata as Hex,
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
