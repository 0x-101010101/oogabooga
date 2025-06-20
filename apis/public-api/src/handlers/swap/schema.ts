import { t, tAddress, tBigIntInput, tHex } from '@oogabooga/core/elysia'
import { LiquidityProviders, WNATIVE_ADDRESS } from '@oogabooga/graph'
import { RouteStatus } from '@oogabooga/graph/tines'
import { zeroAddress } from 'viem'
import { CHAIN_ID } from '../../config'
import { tBigIntAmount } from '../../utils'

export const swapQuery = t.Object({
  tokenIn: tAddress({
    description: 'Input token address',
    default: zeroAddress,
  }),
  tokenOut: tAddress({
    description: 'Output token address',
    default: WNATIVE_ADDRESS[CHAIN_ID],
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
      example: 0.01,
      exclusiveMinimum: 0,
      maximum: 1,
      default: 0.02,
      description:
        'Slippage tolerance in decimal between 0 (0%) and 1 (100%), default 0.02 (=2%)',
    }),
  ),
  liquiditySources: t.Optional(
    t.Array(t.Enum(LiquidityProviders), {
      description:
        'Specify which liquidity sources to use on path finding. Otherwise all will be used by default',
    }),
  ),
  liquiditySourcesBlacklist: t.Optional(
    t.Array(t.Enum(LiquidityProviders), {
      description:
        'Specify which liquidity sources to not use on path finding. Otherwise all will be used by default',
    }),
  ),
  poolBlacklist: t.Optional(
    t.Array(tAddress(), {
      description:
        'Specify which pool addresses to not use on path finding. Otherwise all will be used by default. Becareful as some pools share the same poolAddress and the blacklist will ignore multiple pools',
    }),
  ),
  referralCode: t.Optional(
    t.Number({
      description: 'Partner referral code',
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
      blockNumber: t.Number({
        default: 1068258,
      }),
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
          hasExecutionParams: t.Literal(true),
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
    t.Composite([
      tradeMetadata({
        title: 'Successful Swap Response',
      }),
      t.Object({
        hasExecutionParams: t.Literal(false),
      }),
    ]),
    t.Object(
      {
        status: t.Literal(RouteStatus.NoWay, { example: RouteStatus.NoWay }),
        blockNumber: t.Number({
          default: 1068258,
        }),
      },
      {
        title: 'No Route Available',
      },
    ),
  ],
  {},
)
