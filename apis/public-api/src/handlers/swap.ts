import { zValidator } from '@hono/zod-validator'
import { ExtractorClient } from '@oogabooga/router'
import { Address as zAddress } from 'abitype/zod'
import { Hono } from 'hono'
import { Type } from 'sushi/currency'
import { NativeWrapProvider, Router, makeAPI02Object } from 'sushi/router'
import {
  PrepareTransactionRequestErrorType,
  encodeFunctionData,
  parseAbiItem,
} from 'viem'
import { z } from 'zod'
import { client } from '~/client'

import { CHAIN_ID, POOL_FETCH_TIMEOUT, ROUTER_ADDRESS } from '~/config'
import { extractor } from '~/extractor'
import { formatPreparedTx, zBigInt } from '~/utils'
import { RouteStatus } from '../../../../packages/sushi/dist/tines/Graph'

const app = new Hono()

const schema = z.object({
  tokenIn: zAddress,
  tokenOut: zAddress,
  amount: zBigInt,
  from: zAddress,
  to: z.optional(zAddress),
  slippage: z.coerce.number().gte(0).lte(1).default(0.01),
})

const nativeProvider = new NativeWrapProvider(
  CHAIN_ID,
  // @ts-ignore
  undefined, // actually it is not used
)

const delay = async (ms: number) => new Promise((res) => setTimeout(res, ms))

async function processUnknownToken(
  extractor: ExtractorClient,
  p: Promise<Type | undefined>,
) {
  const token = await p
  if (!token) return
  await Promise.any([
    extractor.fetchTokenPools(token),
    delay(POOL_FETCH_TIMEOUT),
  ])
  return token
}

app.get('/swap', zValidator('query', schema), async (c) => {
  let {
    tokenIn: _tokenIn,
    tokenOut: _tokenOut,
    amount,
    from,
    to,
    slippage,
  } = c.req.valid('query')
  // Assign default to be same as from
  to = to ?? from

  type T = Type | undefined | Promise<Type | undefined>
  let tokenIn: T = extractor.getToken(_tokenIn)
  let tokenOut: T = extractor.getToken(_tokenOut)

  // let tokensAreKnown = true
  if (tokenIn instanceof Promise) {
    // tokensAreKnown = false
    tokenIn = await processUnknownToken(extractor, tokenIn)
  }
  if (tokenOut instanceof Promise) {
    // tokensAreKnown = false
    tokenOut = await processUnknownToken(extractor, tokenOut)
  }

  if (!tokenIn || !tokenOut) {
    return c.body(
      `Unknown token ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
      422,
    )
  }

  // TODO: optimise this step
  const poolCodes = await extractor.getAllPoolCodes()
  // Add wrappers
  nativeProvider.getCurrentPoolList().forEach((p) => poolCodes.push(p))

  const poolCodesMap = new Map()
  poolCodes.forEach((pc) => poolCodesMap.set(pc.pool.uniqueID(), pc))

  const bestRoute = Router.findBestRoute(
    poolCodesMap,
    CHAIN_ID,
    tokenIn,
    amount,
    tokenOut,
    30e9, // TODO: fix gas price
  )

  const rpParams = Router.routeProcessor4Params(
    poolCodesMap,
    bestRoute,
    tokenIn,
    tokenOut,
    to,
    ROUTER_ADDRESS,
    [],
    slippage,
  )

  if (bestRoute.status === RouteStatus.NoWay) {
    return c.json({
      ...makeAPI02Object(bestRoute, rpParams, ROUTER_ADDRESS),
      tx: {},
    })
  }

  const data = encodeFunctionData({
    abi: [
      parseAbiItem(
        'function processRoute(address tokenIn,uint256 amountIn,address tokenOut,uint256 amountOutMin,address to,bytes memory route) external returns (uint256 amountOut)',
      ),
    ],
    functionName: 'processRoute',
    args: [
      rpParams.tokenIn,
      rpParams.amountIn,
      rpParams.tokenOut,
      rpParams.amountOutMin,
      rpParams.to,
      rpParams.routeCode,
    ],
  })

  // Verify and prepare the transaction
  try {
    const tx = await client.prepareTransactionRequest({
      account: from,
      to: ROUTER_ADDRESS,
      data,
      value: rpParams.value,
      chain: null,
    })

    const res = {
      ...makeAPI02Object(bestRoute, rpParams, ROUTER_ADDRESS),
      tx: formatPreparedTx(tx),
    }
    return c.json(res)
  } catch (e) {
    const error = e as PrepareTransactionRequestErrorType
    if (error.name === 'EstimateGasExecutionError') {
      console.error('EstimateGasExecutionError', error)
      return c.json(
        {
          error: error.details,
          message: error.shortMessage,
        },
        400,
      )
    }
    return c.json({ error }, 400)
  }
})

export default app
