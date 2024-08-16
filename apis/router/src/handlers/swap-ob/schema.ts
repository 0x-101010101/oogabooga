import { zBigInt } from '@oogabooga/utils'
import { Address as zAddress } from 'abitype/zod'
import { LiquidityProviders } from 'sushi/router'
import z from 'zod'

export const querySchemaOb = z.object({
  tokenIn: zAddress,
  tokenOut: zAddress,
  amount: zBigInt.refine((v) => v > 0n, {
    message: 'Amount should be greater than 0',
  }),
  to: zAddress.optional(),
  maxSlippage: z.coerce.number().gt(0).lte(1).optional(),
  liquidityProviders: z
    .union([
      z.array(z.nativeEnum(LiquidityProviders)),
      z.nativeEnum(LiquidityProviders),
    ])
    .optional(),
})
