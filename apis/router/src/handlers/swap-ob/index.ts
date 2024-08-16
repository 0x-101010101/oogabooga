import { type RouterProvider, swap } from '@oogabooga/router'
import { logger } from '@oogabooga/utils'
import type { Request, Response } from 'express'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from 'sushi/config'
import type { Address } from 'viem'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics.js'
import { CHAIN_ID, MAX_TIME_WITHOUT_NETWORK_UPDATE } from '../../config.js'
import { querySchemaOb } from './schema.js'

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

function handler(
  qSchema: typeof querySchemaOb,
  routerAddress: Address,
  executorAddress: Address,
) {
  return (client: RouterProvider, hasBody = false) => {
    const { extractorClient } = client
    return async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 's-maxage=2, stale-while-revalidate=28')
      try {
        const statistics = swapRequestStatistics.requestProcessingStart()
        const parsed = qSchema.safeParse(hasBody ? req.body : req.query)

        if (!parsed.success) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.WRONG_INPUT_PARAMS,
          )
          return res.status(422).json({
            error: 'Request parameters parsing error',
            ...parsed.error.format(),
          })
        }

        const {
          amount,
          tokenIn: _tokenIn,
          tokenOut: _tokenOut,
          to,
          maxSlippage,
          liquidityProviders: _liquidityProviders,
        } = parsed.data

        if (
          extractorClient.lastUpdatedTimestamp +
            MAX_TIME_WITHOUT_NETWORK_UPDATE <
          Date.now()
        ) {
          logger.error(
            `No data gathered for ${MAX_TIME_WITHOUT_NETWORK_UPDATE}ms`,
          )
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.NO_FRESH_DATA,
          )
          return res.status(500).send(`Network ${CHAIN_ID} data timeout`)
        }

        const tokenIn = extractorClient.getKnownToken(_tokenIn)
        const tokenOut = extractorClient.getKnownToken(_tokenOut)

        if (!tokenIn || !tokenOut) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.UNSUPPORTED_TOKENS,
          )
          return res
            .status(422)
            .send(
              `Unknown token ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
            )
        }

        // Flatten
        const liquidityProviders =
          _liquidityProviders === undefined
            ? []
            : Array.isArray(_liquidityProviders)
              ? _liquidityProviders
              : [_liquidityProviders]

        const swapResult = swap({
          chainId: CHAIN_ID,
          routerProvider: client,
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
          return res.json(swapResult)
        }

        if (swapResult.hasExecutionArgs) {
          return res.json({
            status: swapResult.status,
            ...swapResult.routeMetadata,
            routerAddr: swapResult.routerAddr,
            routerArgs: swapResult.routerArgs,
          })
        }

        return res.json({
          status: swapResult.status,
          ...swapResult.routeMetadata,
        })
      } catch (e) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNKNOWN_EXCEPTION,
        )
        logger.error('Swap error', e)
        return res.status(500).type('text').send('Error computing path')
      }
    }
  }
}

// TODO: improve this typing
if (CHAIN_ID !== 80084) {
  throw new Error('CHAIN_ID is invalid for 80084')
}

export const swapOB = handler(
  querySchemaOb,
  OB_ROUTER_ADDRESS[CHAIN_ID],
  OB_EXECUTOR_ADDRESS[CHAIN_ID],
)
