import { ExtractorClient } from '@oogabooga/router'
import { Elysia, t } from 'elysia'
import { Type } from 'sushi/currency'
import { NativeWrapProvider, Router, makeAPI02Object } from 'sushi/router'
import { RouteStatus } from 'sushi/tines'
import { Address, encodeFunctionData, parseAbiItem } from 'viem'

import { CHAIN_ID, POOL_FETCH_TIMEOUT, ROUTER_ADDRESS } from '~/config'
import { extractor, gasPriceProvider } from '~/extractor'
import { tAddress } from '~/utils'

const swapQuery = t.Object({
  tokenIn: tAddress({
    description: 'Input token address',
  }),
  tokenOut: tAddress({
    description: 'Output token address',
  }),
  amount: t.Numeric({
    examples: [1000000000000000],
    exclusiveMinimum: 0,
    multipleOf: 1,
    description: 'Amount of tokenIn to swap',
  }),
  from: tAddress({
    description: 'Sender address',
  }),
  to: t.Optional(
    tAddress({
      description: 'Recipient address, default is the `from` field',
    }),
  ),
  slippage: t.Numeric({
    examples: [0.01],
    exclusiveMinimum: 0,
    maximum: 1,
    default: 0.01,
    description:
      'Slippage tolerance in percentage between 0 and 1, default 0.01 (1%)',
  }),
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

const app = new Elysia({
  prefix: '/swap',
  detail: {
    tags: ['Swap'],
  },
}).get(
  '',
  async ({ query: { slippage, ...query }, error }) => {
    const from = query.from as Address
    const to = (query.to ?? from) as Address
    const amount = BigInt(query.amount)

    type T = Type | undefined | Promise<Type | undefined>
    let tokenIn: T = extractor.getToken(query.tokenIn)
    let tokenOut: T = extractor.getToken(query.tokenOut)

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
      return error(
        422,
        `Unknown token ${
          tokenIn === undefined ? query.tokenIn : query.tokenOut
        }`,
      )
    }

    // TODO: optimise this step
    const poolCodes = await extractor.getAllPoolCodes()
    // Add wrappers
    nativeProvider.getCurrentPoolList().forEach((p) => poolCodes.push(p))

    const poolCodesMap = new Map()
    poolCodes.forEach((pc) => poolCodesMap.set(pc.pool.uniqueID(), pc))

    const gasPrice = gasPriceProvider.getGasPrice()
    const bestRoute = Router.findBestRoute(
      poolCodesMap,
      CHAIN_ID,
      tokenIn,
      BigInt(amount),
      tokenOut,
      gasPrice,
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
      return {
        ...makeAPI02Object(bestRoute, rpParams, ROUTER_ADDRESS),
        tx: {},
      }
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
    const res = {
      ...makeAPI02Object(bestRoute, rpParams, ROUTER_ADDRESS),
      tx: {
        account: from,
        to: ROUTER_ADDRESS,
        data,
        value: rpParams.value?.toString() ?? '0',
      },
    }
    return res
  },
  {
    query: swapQuery,
    detail: {
      summary: 'Swap tokens',
      description: 'Get the calldata for swapping tokens',
    },
    // response: {
    //   200: t.Object({
    //     tx: t.Object({
    //       account: tAddress,
    //       to: tAddress,
    //       data: t.String(),
    //       value: t.String(),
    //     }),
    //     route: t.Object({
    //       status: t.String(),
    //       amountIn: t.Numeric(),
    //       amountOut: t.Numeric(),
    //       amountOutMin: t.Numeric(),
    //       route: t.Array(tAddress),
    //       routeCode: t.String(),
    //     }),
    //   }),
    //   422: t.String(),
    // },
  },
)

export default app
