import { t, tAddress, tBigIntInput, tHex } from '@oogabooga/core/elysia'
import {} from 'sushi'
import { RouteStatus } from 'sushi/tines'
import { zeroAddress } from 'viem'
import { tBigIntAmount } from '~/utils'

export const airdropQuery = t.Object({
  tokens: t.Array(
    tAddress({
      description: 'Airdrop token address',
      default: zeroAddress,
    }),
  ),
  amounts: t.Array(
    tBigIntInput({
      description: 'Amount of input token',
      exclusiveMinimum: 0,
      default: 1e18,
    }),
  ),
  recipients: t.Array(
    tAddress({
      description: 'Recipient addresses to send tokens to',
    }),
  ),
  sender: tAddress({
    description: 'Senders addresses who is air dropping the tokens',
  }),
})

const txResponse = t.Object({
  to: tAddress(),
  data: tHex(),
  value: tBigIntAmount(),
})

const routerParams = t.Object({
  swapTokenInfo: t.Object({
    inputToken: tAddress(),
    inputAmount: tBigIntAmount(),
    outputToken: tAddress(),
    outputQuote: tBigIntAmount(),
    outputMin: tBigIntAmount({ example: '900000000000000' }),
    outputReceiver: tAddress(),
  }),
  pathDefinition: t.String({
    example: '0x7f746573743200',
  }),
  executor: tAddress(),
  referralCode: t.Numeric({
    example: 1,
  }),
  value: t.Optional(tBigIntAmount()),
})

const routeResponse = t.Array(
  t.Object({
    poolAddress: tAddress(),
    poolType: t.String({
      example: 'Classic',
    }),
    poolName: t.String({
      example: 'KodiakV2 0.3%',
    }),
    liquiditySource: t.String({
      example: 'KodiakV2',
    }),
    poolFee: t.Number({
      example: 0.003,
    }),
    tokenFrom: t.Number({
      example: 1,
      description: 'Token index from `tokens` array',
    }),
    tokenTo: t.Number({
      example: 2,
      description: 'Token index from `tokens` array',
    }),
    share: t.Number({
      example: 1,
    }),
    assumedAmountIn: tBigIntAmount(),
    assumedAmountOut: tBigIntAmount(),
  }),
)

const tokenResponse = t.Object({
  address: tAddress(),
  name: t.String({ example: 'HONEY' }),
  symbol: t.String({ example: 'HONEY' }),
  decimals: t.Number({ example: 18 }),
})

type ObjectOptions = Parameters<typeof t.Object>['1']

const tradeMetadata = (options?: ObjectOptions) =>
  t.Object(
    {
      status: t.Union(
        [
          t.Literal(RouteStatus.Success, { title: 'Success' }),
          t.Literal(RouteStatus.Partial, { title: 'Partial' }),
        ],
        {
          example: RouteStatus.Success,
        },
      ),
      tokenFrom: t.Number({
        example: 1,
        description: 'Token index from `tokens` array',
      }),
      tokenTo: t.Number({
        example: 2,
        description: 'Token index from `tokens` array',
      }),
      price: t.Number({ example: 280 }),
      priceImpact: t.Number({ example: -0.025 }),
      tokens: t.Array(tokenResponse, {
        description: 'Array of tokens used in the swap route',
      }),
      amountIn: tBigIntAmount(),
      amountOutFee: tBigIntAmount(),
      assumedAmountOut: tBigIntAmount(),
    },
    options,
  )

export const swapResponse = t.Union(
  [
    t.Composite(
      [
        tradeMetadata(),
        t.Object({
          route: routeResponse,
          tx: txResponse,
          routerAddr: tAddress(),
          routerParams: routerParams,
        }),
      ],
      {
        title: 'Successful Swap Response with Execution Arguments',
      },
    ),
    tradeMetadata({
      title: 'Successful Swap Response',
    }),
    t.Object(
      {
        status: t.Literal(RouteStatus.NoWay, { example: RouteStatus.NoWay }),
      },
      {
        title: 'No Route Available',
      },
    ),
  ],
  {},
)
