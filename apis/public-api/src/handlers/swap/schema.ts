import { t } from 'elysia'
import { LiquidityProviders } from 'sushi'
import { RouteStatus } from 'sushi/tines'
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

export const swapQuery = t.Object({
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
  liquiditySources: t.Optional(t.Array(t.Enum(LiquidityProviders))),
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
  amountOutFee: tBigIntAmount(),
  assumedAmountOut: tBigIntAmount(),
})

export const swapResponse = t.Union(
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
