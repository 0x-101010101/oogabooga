import { ExtractorClient, RouterProvider } from '@oogabooga/router'
import { Request, Response } from 'express'
import { ChainId } from 'sushi/chain'
import {
  ROUTE_PROCESSOR_3_2_ADDRESS,
  ROUTE_PROCESSOR_4_ADDRESS,
  RouteProcessor3_2ChainId,
} from 'sushi/config'
import { Type } from 'sushi/currency'
import {
  NativeWrapProvider,
  Router,
  RouterLiquiditySource,
  makeAPI02Object,
} from 'sushi/router'
import { Address } from 'viem'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics.js'
import {
  CHAIN_ID,
  MAX_TIME_WITHOUT_NETWORK_UPDATE,
  POOL_FETCH_TIMEOUT,
} from '../../config.js'
import { querySchema3_2 } from './schema.js'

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
  qSchema: typeof querySchema3_2,
  rpCode: typeof Router.routeProcessor3_2Params,
  rpAddress: Address,
) {
  return (client: RouterProvider) => {
    const { extractorClient } = client
    return async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 's-maxage=2, stale-while-revalidate=28')
      try {
        const statistics = swapRequestStatistics.requestProcessingStart()

        let parsed: ReturnType<typeof querySchema3_2.safeParse> | undefined
        try {
          parsed = qSchema.safeParse(req.body)
        } catch (_e) {}
        if (!parsed || !parsed.success) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.WRONG_INPUT_PARAMS,
          )
          return res.status(422).send('Request parameters parsing error')
        }

        const permittedValue = parsed.data.permits?.[0]?.value
        if (permittedValue && permittedValue < parsed.data.amount) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.PERMIT_AMOUNT_LESS_THAN_AMOUNT,
          )
          return res.status(422).send('Permit amount less than swap amount')
        }

        const {
          tokenIn: _tokenIn,
          tokenOut: _tokenOut,
          amount,
          source,
          to,
          maxPriceImpact,
        } = parsed.data

        if (
          extractorClient.lastUpdatedTimestamp +
            MAX_TIME_WITHOUT_NETWORK_UPDATE <
          Date.now()
        ) {
          console.log('no fresh data')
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

        const gasPrice = client.gasPriceProvider.currGasPrice
        const bestRoute = Router.findBestRoute(
          poolCodesMap,
          CHAIN_ID as ChainId,
          tokenIn,
          amount,
          tokenOut,
          gasPrice,
        )

        const json = makeAPI02Object(
          bestRoute,
          to
            ? rpCode(
                poolCodesMap,
                bestRoute,
                tokenIn,
                tokenOut,
                to,
                rpAddress,
                parsed.data.permits ?? [],
                maxPriceImpact,
                source ?? RouterLiquiditySource.Sender,
              )
            : undefined,
          rpAddress,
        )

        if (json && permittedValue) {
          json.permittedValue = permittedValue.toString()
          json.permits = parsed?.data?.permits?.map((p) => ({
            ...p,
            value: p.value.toString(),
            deadline: p.deadline.toString(),
          }))
        }

        swapRequestStatistics.requestWasProcessed(statistics, tokensAreKnown)
        return res.json(json)
      } catch (e) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNKNOWN_EXCEPTION,
        )
        throw e
      }
    }
  }
}

export const swapV3_2 = handler(
  querySchema3_2,
  Router.routeProcessor3_2Params,
  ROUTE_PROCESSOR_3_2_ADDRESS[CHAIN_ID as RouteProcessor3_2ChainId],
)

export const swapV4 = handler(
  querySchema3_2,
  Router.routeProcessor4Params,
  ROUTE_PROCESSOR_4_ADDRESS[CHAIN_ID],
)
