import { RouterLiquiditySource } from 'sushi/router'
import { isAddress } from 'viem'
import z from 'zod'

export const querySchema3_2 = z.object({
  tokenIn: z.string(),
  tokenOut: z.string(),
  amount: z.string().transform((amount) => BigInt(amount)),
  gasPrice: z.optional(z.coerce.number().int().gt(0)),
  source: z.optional(z.nativeEnum(RouterLiquiditySource)),
  to: z
    .optional(z.string())
    .transform((to) => (to && isAddress(to) ? to : undefined)),
  preferSushi: z.optional(z.coerce.boolean()),
  maxPriceImpact: z.optional(z.coerce.number()),
  permits: z.optional(
    z.array(
      z.object({
        v: z.number().positive().max(255),
        r: z.string().length(66),
        s: z.string().length(66),
        value: z.string().transform((value) => BigInt(value)),
        deadline: z.string().transform((deadline) => BigInt(deadline)),
      }),
    ),
  ),
})
