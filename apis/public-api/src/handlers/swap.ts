import { swap } from '@oogabooga/router'
import { Elysia, t } from 'elysia'
import { RouteStatus } from 'sushi/tines'

import { CHAIN_ID, EXECUTOR_ADDRESS, ROUTER_ADDRESS } from '~/config'
import { routerProvider } from '~/providers'
import { tAddress } from '~/utils'

const tBigIntInput = t
  .Transform(
    t.Numeric({
      examples: [1000000000000000],
      exclusiveMinimum: 0,
      multipleOf: 1,
      description: 'Amount of tokenIn to swap',
    }),
  )
  .Decode(BigInt)
  .Encode(Number)

const tBigIntAmount = (example?: string) =>
  t.String({
    examples: example ? [example] : ['1000000000000000'],
  })

const swapQuery = t.Object({
  tokenIn: tAddress({
    description: 'Input token address',
    examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
  }),
  tokenOut: tAddress({
    description: 'Output token address',
  }),
  amount: tBigIntInput,
  to: tAddress({
    description: 'Recipient address, if not set, calldata cannot be generated',
  }),
  slippage: t.Numeric({
    examples: [0.01],
    exclusiveMinimum: 0,
    maximum: 1,
    default: 0.02,
    description:
      'Slippage tolerance in percentage between 0 and 1, default 0.02 (2%)',
  }),
})

const txResponse = t.Object({
  to: tAddress(),
  data: t.String({
    examples: ['0x7f746573743200'],
  }),
  value: tBigIntAmount(),
})

const routerParams = t.Object({
  swapTokenInfo: t.Object({
    inputToken: tAddress(),
    inputAmount: tBigIntAmount(),
    outputToken: tAddress(),
    outputQuote: tBigIntAmount(),
    outputMin: tBigIntAmount('900000000000000'),
    outputReceiver: tAddress(),
  }),
  pathDefinition: t.String({
    examples: ['0x7f746573743200'],
  }),
  executor: tAddress(),
  referralCode: t.Numeric({
    examples: [1],
  }),
  value: t.Optional(tBigIntAmount()),
})

const routeResponse = t.Array(
  t.Object({
    poolAddress: tAddress(),
    poolType: t.String({
      examples: ['Classic'],
    }),
    poolName: t.String({
      examples: ['KodiakV2 0.3%'],
    }),
    liquidityProvider: t.String({
      examples: ['KodiakV2'],
    }),
    poolFee: t.Numeric({
      examples: [0.003],
    }),
    tokenFrom: t.Numeric({
      examples: [1],
    }),
    tokenTo: t.Numeric({
      examples: [2],
    }),
    share: t.Numeric({
      examples: [1],
    }),
    assumedAmountIn: tBigIntAmount(),
    assumedAmountOut: tBigIntAmount(),
  }),
)

const tokenResponse = t.Object({
  address: tAddress(),
  name: t.String({ examples: ['HONEY'] }),
  symbol: t.String({ examples: ['HONEY'] }),
  decimals: t.Numeric({ examples: [18] }),
})

const tradeMetadata = t.Object({
  status: t.Union(
    [t.Literal(RouteStatus.Success), t.Literal(RouteStatus.Partial)],
    {
      examples: [RouteStatus.Success],
    },
  ),
  tokens: t.Array(tokenResponse),
  tokenFrom: t.Numeric({ examples: [1] }),
  tokenTo: t.Numeric({ examples: [2] }),
  swapPrice: t.Numeric({ examples: [280] }),
  primaryPrice: t.Numeric({ examples: [280] }),
  priceImpact: t.Numeric({ examples: [-0.025] }),
  amountIn: tBigIntAmount(),
  competitorAmountOut: tBigIntAmount(),
  assumedAmountOut: tBigIntAmount(),
})

const swapResponse = t.Union(
  [
    t.Composite([
      tradeMetadata,
      t.Object({
        route: routeResponse,
        tx: txResponse,
        routerAddr: tAddress(),
        routerParams: routerParams,
      }),
    ]),
    tradeMetadata,
    t.Object({
      status: t.Literal(RouteStatus.NoWay, { examples: [RouteStatus.NoWay] }),
    }),
  ],
  {},
)

const app = new Elysia({
  prefix: '/swap',
  detail: {
    tags: ['Swap'],
  },
})
  .decorate({
    routerProvider,
  })
  .get(
    '/',
    async ({ query, error, routerProvider }) => {
      const amount = BigInt(query.amount)

      try {
        const tokenIn = routerProvider.extractorClient.getKnownToken(
          query.tokenIn,
        )
        const tokenOut = routerProvider.extractorClient.getKnownToken(
          query.tokenOut,
        )

        if (!tokenIn || !tokenOut) {
          return error(
            422,
            `Unknown token ${
              tokenIn === undefined ? query.tokenIn : query.tokenOut
            }`,
          )
        }

        const swapInfo = swap({
          chainId: CHAIN_ID,
          routerProvider: routerProvider,
          tokenIn: tokenIn,
          tokenOut: tokenOut,
          amountIn: amount,
          routerAddress: ROUTER_ADDRESS,
          executorAddress: EXECUTOR_ADDRESS,
          maxSlippage: query.slippage,
          referralCode: 2,
          to: query.to,
        })

        if (swapInfo.status === RouteStatus.NoWay) {
          return { status: RouteStatus.NoWay }
        }

        const routeMetadata = {
          status: swapInfo.status,

          tokens: swapInfo.routeMetadata.tokens,
          tokenFrom: swapInfo.routeMetadata.tokenFrom!,
          tokenTo: swapInfo.routeMetadata.tokenTo!,
          amountIn: swapInfo.routeMetadata.amountIn,

          swapPrice: swapInfo.routeMetadata.swapPrice!,
          primaryPrice: swapInfo.routeMetadata.primaryPrice!,
          priceImpact: swapInfo.routeMetadata.priceImpact!,

          assumedAmountOut: swapInfo.routeMetadata.assumedAmountOut,
          competitorAmountOut:
            swapInfo.routeMetadata.competitorAmountOut.toString(),
          route: swapInfo.routeMetadata.route,
        }

        if (!swapInfo.hasExecutionArgs) {
          return routeMetadata
        }

        return {
          ...routeMetadata,
          tx: {
            to: swapInfo.routerAddr,
            data: swapInfo.routerArgs.txdata,
            value: swapInfo.routerArgs.value?.toString() ?? '0',
          },
          routerAddr: swapInfo.routerAddr,
          routerParams: {
            swapTokenInfo: swapInfo.routerArgs.swapTokenInfo,
            pathDefinition: swapInfo.routerArgs.pathDefinition,
            executor: swapInfo.routerArgs.executor,
            referralCode: swapInfo.routerArgs.referralCode,
            value: swapInfo.routerArgs.value?.toString() ?? '0',
          },
        }
      } catch (e) {
        if (e instanceof Error) {
          return error(422, e.message)
        }
        return error(422, 'Unknown error')
      }
    },
    {
      query: swapQuery,
      detail: {
        summary: 'Swap tokens',
        description: 'Get the calldata for swapping tokens',
      },
      response: {
        200: swapResponse,
        422: t.String(),
      },
    },
  )

export default app
