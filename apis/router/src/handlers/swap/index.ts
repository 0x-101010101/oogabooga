import { SwapService } from '@oogabooga/router'
import { Elysia, logger } from '@oogabooga/utils'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from 'sushi/config'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics.js'
import { CHAIN_ID, MAX_TIME_WITHOUT_NETWORK_UPDATE } from '../../config.js'
import { routerProvider } from '../../services.js'
import { querySwapSchema } from './schema.js'

// Can be used in the future to support new tokens
// const delay = async (ms: number) => new Promise((res) => setTimeout(res, ms))
// type T = Type | undefined | Promise<Type | undefined>
// getToken from extractorClient
// async function processUnknownToken(
//   client: ExtractorClient,
//   p: Promise<Type | undefined>,
// ) {
//   const token = await p
//   if (!token) return
//   await Promise.any([client.fetchTokenPools(token), delay(POOL_FETCH_TIMEOUT)])
//   return token
// }

// TODO: improve this typing
if (CHAIN_ID !== 80084) {
  throw new Error('CHAIN_ID is invalid for 80084')
}

const routerAddress = OB_ROUTER_ADDRESS[CHAIN_ID]
const executorAddress = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const swapController = new Elysia({
  prefix: `/swap/v1/${CHAIN_ID}`,
})
  .decorate({
    routerProvider,
  })
  .get(
    '/',
    ({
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

      const tokenIn = routerProvider.extractorClient.getKnownToken(_tokenIn)
      const tokenOut = routerProvider.extractorClient.getKnownToken(_tokenOut)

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
        const swapResult = SwapService.swap({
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
            routerAddr: swapResult.routerAddr,
            routerArgs: swapResult.routerArgs,
          }
        }

        return {
          status: swapResult.status,
          ...swapResult.routeMetadata,
        }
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
    },
  )
