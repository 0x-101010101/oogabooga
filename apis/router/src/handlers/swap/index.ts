import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { SwapService } from '@oogabooga/router'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from 'sushi/config'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics'
import { CHAIN_ID, MAX_TIME_WITHOUT_NETWORK_UPDATE } from '../../config'
import { routerProvider } from '../../services'
import { paramSwapSchema, querySwapSchema } from './schema'

if (CHAIN_ID !== 80084) {
  throw new Error('CHAIN_ID is invalid for 80084')
}

const routerAddress = OB_ROUTER_ADDRESS[CHAIN_ID]
const executorAddress = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const swapController = new Elysia({
  prefix: '/swap/v1', // Static prefix
})
  .decorate({
    routerProvider,
  })
  .get(
    '/:chainId', // Dynamic path component
    async ({
      params: { chainId },
      query: {
        amount,
        tokenIn: _tokenIn,
        tokenOut: _tokenOut,
        to,
        maxSlippage,
        liquidityProviders = [],
      },
      set,
      routerProvider,
      error,
    }) => {
      set.headers['cache-control'] = 's-maxage=2, stale-while-revalidate=28'

      const statistics = swapRequestStatistics.requestProcessingStart()

      // Validate chainId
      if (chainId !== CHAIN_ID) {
        return error(400, `Invalid chainId: ${chainId}`)
      }

      if (
        routerProvider.extractorClient.lastUpdatedTimestamp +
          MAX_TIME_WITHOUT_NETWORK_UPDATE <
        Date.now()
      ) {
        logger.error(
          `No data gathered for ${MAX_TIME_WITHOUT_NETWORK_UPDATE}ms`,
        )
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.NO_FRESH_DATA,
        )
        return error(500, `Network ${CHAIN_ID} data timeout`)
      }

      const tokenIn = await routerProvider.extractorClient.getToken(_tokenIn)
      const tokenOut = await routerProvider.extractorClient.getToken(_tokenOut)

      if (!tokenIn || !tokenOut) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNSUPPORTED_TOKENS,
        )
        return error(
          422,
          `Unknown token ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
        )
      }

      try {
        const swapResult = await SwapService.swap({
          chainId: CHAIN_ID,
          routerProvider,
          tokenIn,
          tokenOut,
          amountIn: amount,
          to,
          routerAddress,
          executorAddress,
          maxSlippage: maxSlippage ?? 0.02,
          referralCode: 1,
          liquidityProviders,
        })

        swapRequestStatistics.requestWasProcessed(statistics, true)

        if (swapResult.status === 'NoWay') {
          return swapResult
        }

        if (swapResult.hasExecutionArgs) {
          return {
            status: swapResult.status,
            ...swapResult.routeMetadata,
            hasExecutionArgs: true,
            routerAddr: swapResult.routerAddr,
            routerArgs: swapResult.routerArgs,
          } as const
        }

        return {
          status: swapResult.status,
          hasExecutionArgs: false,
          ...swapResult.routeMetadata,
        } as const
      } catch (e) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNKNOWN_EXCEPTION,
        )
        logger.error('Swap error', e)
        return error(500, 'Error computing path')
      }
    },
    {
      query: querySwapSchema,
      params: paramSwapSchema,
    },
  )
