import { zBigInt } from '@oogabooga/utils'
import { LiquidityProviders } from 'sushi/router'
import { isAddress } from 'viem'
import z from 'zod'

export const querySchemaOb = z.object({
  tokenIn: z.string(),
  tokenOut: z.string(),
  amount: zBigInt,
  to: z
    .optional(z.string())
    .transform((to) => (to && isAddress(to) ? to : undefined)),
  maxSlippage: z.optional(z.coerce.number()),
  liquidityProviders: z.optional(z.array(z.nativeEnum(LiquidityProviders))),
})
