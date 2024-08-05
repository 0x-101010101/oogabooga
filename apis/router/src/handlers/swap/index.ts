import type { ExtractorClient, RouterProvider } from '@oogabooga/router'
import { isValidPermitSignature, logger } from '@oogabooga/utils'
import type { Request, Response } from 'express'
import type { ChainId } from 'sushi/chain'
import {
  GASLESS_TX_FORWARDER_ADDRESS,
  type GaslessTxForwarderChainId,
  ROUTE_PROCESSOR_4_ADDRESS,
} from 'sushi/config'
import type { Type } from 'sushi/currency'
import {
  NativeWrapProvider,
  Router,
  RouterLiquiditySource,
  getStaticPoolCodes,
  makeAPI02Object,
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
  forwarderAddress: Address,
) {
  return (client: RouterProvider) => {
    const { extractorClient } = client
    return async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 's-maxage=2, stale-while-revalidate=28')
      try {
        const statistics = swapRequestStatistics.requestProcessingStart()

        const parsed = qSchema.safeParse(req.body)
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
          permitData,
          amount,
          tokenIn: _tokenIn,
          tokenOut: _tokenOut,
          source,
          to,
          maxPriceImpact,
          liquidityProviders,
        } = parsed.data

        if (permitData) {
          const validPermitSignature = await isValidPermitSignature(permitData)
          if (!validPermitSignature) {
            swapRequestStatistics.requestRejected(
              ResponseRejectReason.PERMIT_SIGNATURE_INVALID,
            )
            return res.status(422).send('Permit signature is invalid')
          }

          const deadline = permitData.message.deadline
          if (deadline < BigInt(Math.ceil(Date.now() / 1000))) {
            swapRequestStatistics.requestRejected(
              ResponseRejectReason.PERMIT_DEADLINE_EXPIRED,
            )
            return res.status(422).send('Permit deadline is expired')
          }

          const permittedValue = permitData.message.value
          if (permittedValue < amount) {
            swapRequestStatistics.requestRejected(
              ResponseRejectReason.PERMIT_AMOUNT_LESS_THAN_AMOUNT,
            )
            return res.status(422).send('Permit amount less than swap amount')
          }
        }

        if (
          extractorClient.lastUpdatedTimestamp +
            MAX_TIME_WITHOUT_NETWORK_UPDATE <
          Date.now()
        ) {
          logger.info('no fresh data')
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
        const bestRoute = Router.findBestRoute(
          poolCodesMap,
          CHAIN_ID as ChainId,
          tokenIn,
          amount,
          tokenOut,
          gasPrice,
        )

        const permitArray = permitData
          ? [
              {
                ...permitData.permit,
                value: permitData.message.value,
                deadline: permitData.message.deadline,
              },
            ]
          : []

        const json = makeAPI02Object(
          bestRoute,
          to
            ? rpCode({
                poolCodesMap,
                route: bestRoute,
                fromToken: tokenIn,
                toToken: tokenOut,
                to,
                RPAddr: rpAddress,
                gaslessForwarderAddress: forwarderAddress,
                isGaslessTx: parsed.data.isGaslessTx,
                permits: permitArray,
                maxPriceImpact,
                source: source ?? RouterLiquiditySource.Sender,
              })
            : undefined,
          rpAddress,
          forwarderAddress,
          permitData?.message.value,
        )

        swapRequestStatistics.requestWasProcessed(statistics, tokensAreKnown)
        return res.json(json)
      } catch (e) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNKNOWN_EXCEPTION,
        )
        logger.error('Swap error', e)
        return res.status(500).type('text').send('Error while computing route')
      }
    }
  }
}

export const swapV4 = handler(
  querySchema3_2,
  Router.routeProcessor4Params,
  ROUTE_PROCESSOR_4_ADDRESS[CHAIN_ID],
  GASLESS_TX_FORWARDER_ADDRESS[CHAIN_ID as GaslessTxForwarderChainId],
)
