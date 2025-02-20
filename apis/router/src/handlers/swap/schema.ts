import { t, tAddress, tBigIntInput } from '@oogabooga/core/elysia'
import { LiquidityProviders } from '@oogabooga/graph/router'

export const liquidityProvidersSchema = t.Array(t.Enum(LiquidityProviders))

export const querySwapSchema = t.Object({
  tokenIn: tAddress(),
  tokenOut: tAddress(),
  amount: tBigIntInput({
    exclusiveMinimum: 0,
  }),
  to: t.Optional(tAddress()),
  maxSlippage: t.Numeric({ gt: 0, lte: 1, default: 0.02 }),
  liquidityProviders: t.Optional(liquidityProvidersSchema),
})
