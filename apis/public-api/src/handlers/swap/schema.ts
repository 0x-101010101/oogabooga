import { tAddress, tBigIntInput, tHex } from '@oogabooga/core'
import { t } from '@oogabooga/core/elysia'
import { HONEY_ADDRESS, LiquidityProviders } from 'sushi'
import { RouteStatus } from 'sushi/tines'
import { zeroAddress } from 'viem'
import { CHAIN_ID } from '~/config'
import { tBigIntAmount } from '~/utils'

export const swapQuery = t.Object({
  tokenIn: tAddress({
    description: 'Input token address',
    examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
    default: zeroAddress,
  }),
  tokenOut: tAddress({
    description: 'Output token address',
    default: HONEY_ADDRESS[CHAIN_ID],
  }),
  amount: tBigIntInput({
    description: 'Amount of input token',
    exclusiveMinimum: 0,
    default: 1e18,
  }),
  to: t.Optional(
    tAddress({
      description:
        'Recipient address, if not set, calldata cannot be generated',
    }),
  ),
  slippage: t.Optional(
    t.Number({
      examples: [0.01],
      exclusiveMinimum: 0,
      maximum: 1,
      default: 0.02,
      description:
        'Slippage tolerance in percentage between 0 and 1, default 0.02 (2%)',
    }),
  ),
  liquiditySources: t.Optional(
    t.Array(t.Enum(LiquidityProviders), {
      description:
        'Specify which liquidity sources to use on path finding. Otherwise all will be used by default',
    }),
  ),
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
    outputMin: tBigIntAmount({ examples: ['900000000000000'] }),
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
    liquiditySource: t.String({
      examples: ['KodiakV2'],
    }),
    poolFee: t.Number({
      examples: [0.003],
    }),
    tokenFrom: t.Number({
      examples: [1],
      description: 'Token index from `tokens` array',
    }),
    tokenTo: t.Number({
      examples: [2],
      description: 'Token index from `tokens` array',
    }),
    share: t.Number({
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
  decimals: t.Number({ examples: [18] }),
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
          examples: [RouteStatus.Success],
        },
      ),
      tokenFrom: t.Number({
        examples: [1],
        description: 'Token index from `tokens` array',
      }),
      tokenTo: t.Number({
        examples: [2],
        description: 'Token index from `tokens` array',
      }),
      price: t.Number({ examples: [280] }),
      priceImpact: t.Number({ examples: [-0.025] }),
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
        status: t.Literal(RouteStatus.NoWay, { examples: [RouteStatus.NoWay] }),
      },
      {
        title: 'No Route Available',
      },
    ),
  ],
  {},
)
