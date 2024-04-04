import { zValidator } from '@hono/zod-validator'
import { ExtractorClient } from '@oogabooga/router'
import { Address as zAddress } from 'abitype/zod'
import { Hono } from 'hono'
import { Type } from 'sushi/currency'
import { NativeWrapProvider, Router } from 'sushi/router'
import { Address } from 'viem'
import { z } from 'zod'

import { CHAIN_ID, POOL_FETCH_TIMEOUT } from '~/config'
import { extractor } from '~/extractor'
import { zBigInt } from '~/utils'

const app = new Hono()

const schema = z.object({
  tokenIn: z.string(),
  tokenOut: z.string(),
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

const routerAddress: Address = '0x89FE079d1DaeA2dB9Cde973e5AdaA8e2228938ea'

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
    routerAddress,
    [],
    slippage,
  )

  const res = {
    tokenIn: rpParams.tokenIn,
    amountIn: rpParams.amountIn.toString(),
    tokenOut: rpParams.tokenOut,
    amountOutMin: rpParams.amountOutMin.toString(),
    to: rpParams.to,
    routeCode: rpParams.routeCode,
    value: rpParams.value?.toString(),
  }

  return c.json(res)
})

export default app
