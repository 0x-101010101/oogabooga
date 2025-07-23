import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { SwapService } from '@oogabooga/router'
import {
  ALL_TOKENS_AS_BASE,
  BLACKLIST_POOLS,
  CHAIN_ID,
  COMPETITOR_FEE_ENABLED,
  ENABLE_CACHE,
  ENABLE_WORKERS,
  IS_PROD,
  MAX_TIME_WITHOUT_NETWORK_UPDATE,
  OB_FLOW,
  redis,
} from '../../config'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics'
import { extractorClient, workerPool } from '../../services'
import { querySwapSchema } from './schema'

const routerAddress = OB_ROUTER_ADDRESS[CHAIN_ID]
const executorAddress = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const swapController = new Elysia({
  prefix: '/swap/v1', // Static prefix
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
    '', // Dynamic path component
    async ({
      query: {
        amount,
        tokenIn: _tokenIn,
        tokenOut: _tokenOut,
        to,
        maxSlippage,
        liquidityProviders = [],
      },
      set,
      extractorClient,
      swapService,
      error,
    }) => {
      set.headers['cache-control'] = 's-maxage=1, stale-while-revalidate=6'

      const statistics = swapRequestStatistics.requestProcessingStart()

      if (
        extractorClient.lastUpdatedTimestamp + MAX_TIME_WITHOUT_NETWORK_UPDATE <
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

      const tokenIn = await extractorClient.getToken(_tokenIn)
      const tokenOut = await extractorClient.getToken(_tokenOut)

      if (!tokenIn || !tokenOut) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNSUPPORTED_TOKENS,
        )
        return error(
          422,
          `Unknown token ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
        )
      }

      const blockNumber = extractorClient.lastProcessedBlock ?? 0
      const gasPrice = extractorClient.currentGasPrice ?? 0

      if (blockNumber === undefined || gasPrice === undefined) {
        return error(422, 'Router not initialized')
      }

      try {
        const swapResult = await swapService.swap({
          tokenIn,
          tokenOut,
          amountIn: amount,
          to,
          routerAddress,
          executorAddress,
          maxSlippage: maxSlippage ?? 0.02,
          referralCode: 1,
          liquidityProviders,
          poolBlacklist: BLACKLIST_POOLS,
          gasPrice,
          config: {
            useAllTokenAsBase: ALL_TOKENS_AS_BASE,
            enableCompetitorFee: COMPETITOR_FEE_ENABLED,
            obFlow: OB_FLOW,
          },
        })

        swapRequestStatistics.requestWasProcessed(statistics, true)

        if (swapResult.status === 'NoWay') {
          return {
            ...swapResult,
            blockNumber,
          }
        }
        const routeMetadata = SwapService.makeInternalRouteMetadata(
          swapResult.routeMetadata,
        )

        if (swapResult.hasExecutionArgs) {
          return {
            ...routeMetadata,
            status: swapResult.status,
            blockNumber: extractorClient.lastProcessedBlock,
            hasExecutionArgs: true,
            routerAddr: swapResult.routerAddr,
            routerArgs: swapResult.routerArgs,
          } as const
        }

        return {
          ...routeMetadata,
          status: swapResult.status,
          blockNumber: extractorClient.lastProcessedBlock,
          gasPrice,
          hasExecutionArgs: false,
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
    },
  )
