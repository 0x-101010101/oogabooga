import type { ExtractorClient, RouterProvider } from '@oogabooga/router'
import { logger } from '@oogabooga/utils'
import type { Request, Response } from 'express'
import type { ChainId } from 'sushi/chain'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from 'sushi/config'
import type { Type } from 'sushi/currency'
import {
  NativeWrapProvider,
  Router,
  getStaticPoolCodes,
  makeAPIOBObject,
} from 'sushi/router'
import type { Address } from 'viem'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics.js'
import {
  CHAIN_ID,
  MAX_TIME_WITHOUT_NETWORK_UPDATE,
  POOL_FETCH_TIMEOUT,
} from '../../config.js'
import { querySchemaOb } from './schema.js'

const nativeProvider = new NativeWrapProvider(
  CHAIN_ID as ChainId,
  // @ts-ignore
  undefined, // actually it is not used
)

const delay = async (ms: number) => new Promise((res) => setTimeout(res, ms))

async function processUnknownToken(
  client: ExtractorClient,
  p: Promise<Type | undefined>,
) {
  const token = await p
  if (!token) return
  await Promise.any([client.fetchTokenPools(token), delay(POOL_FETCH_TIMEOUT)])
  return token
}

function handler(
  qSchema: typeof querySchemaOb,
  rpCode: typeof Router.routeProcessorOBParams,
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
          liquidityProviders,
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

        type T = Type | undefined | Promise<Type | undefined>
        let tokenIn: T = extractorClient.getToken(_tokenIn)
        let tokenOut: T = extractorClient.getToken(_tokenOut)

        let tokensAreKnown = true
        if (tokenIn instanceof Promise) {
          tokensAreKnown = false
          tokenIn = await processUnknownToken(extractorClient, tokenIn)
        }
        if (tokenOut instanceof Promise) {
          tokensAreKnown = false
          tokenOut = await processUnknownToken(extractorClient, tokenOut)
        }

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

        if (amount === 0n) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.ZERO_AMOUNT,
          )
          return res.status(422).send('Amount must be greater than 0')
        }

        const poolCodesMap = extractorClient.getKnownPoolsForTokens(
          tokenIn,
          tokenOut,
        )
        // Add wrappers
        nativeProvider
          .getCurrentPoolList()
          .forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))

        // Add pools that are static, doesn't rely on the extractor
        getStaticPoolCodes(CHAIN_ID).forEach((p) =>
          poolCodesMap.set(p.pool.uniqueID(), p),
        )

        // Process filtering of pools
        if (liquidityProviders && liquidityProviders.length > 0) {
          for (const [poolCodeId, poolCode] of poolCodesMap) {
            if (
              !liquidityProviders.includes(poolCode.liquidityProvider) &&
              poolCode.liquidityProvider !== 'NativeWrap'
            ) {
              poolCodesMap.delete(poolCodeId)
            }
          }
        }

        const gasPrice = client.gasPriceProvider.currGasPrice
        const { route, competitorAmountOut, referralCode } =
          Router.findBestRouteOB(
            poolCodesMap,
            CHAIN_ID as ChainId,
            tokenIn,
            amount,
            tokenOut,
            gasPrice,
          )

        const json = makeAPIOBObject(
          route,
          to
            ? rpCode({
                poolCodesMap,
                route,
                fromToken: tokenIn,
                toToken: tokenOut,
                to,
                router: routerAddress,
                executor: executorAddress,
                maxSlippage,
                referralCode,
              })
            : undefined,
          routerAddress,
          competitorAmountOut,
        )

        swapRequestStatistics.requestWasProcessed(statistics, tokensAreKnown)
        return res.json(json)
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
  Router.routeProcessorOBParams,
  OB_ROUTER_ADDRESS[CHAIN_ID],
  OB_EXECUTOR_ADDRESS[CHAIN_ID],
)
