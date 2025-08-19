import { t, tAddress, tBigIntInput } from '@oogabooga/core/elysia'
import { tLiquidityProvidersSchema } from '@oogabooga/graph/router'
import { CHAIN_ID } from '../../config'

export const liquidityProvidersSchema = tLiquidityProvidersSchema(CHAIN_ID)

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
