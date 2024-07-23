import { zBigInt } from '@oogabooga/utils'
import { LiquidityProviders, RouterLiquiditySource } from 'sushi/router'
import { type Address, type Hex, isAddress } from 'viem'
import z from 'zod'

export const querySchema3_2 = z.object({
  tokenIn: z.string(),
  tokenOut: z.string(),
  amount: zBigInt,
  gasPrice: z.optional(z.coerce.number().int().gt(0)),
  source: z.optional(z.nativeEnum(RouterLiquiditySource)),
  to: z
    .optional(z.string())
    .transform((to) => (to && isAddress(to) ? to : undefined)),
  preferSushi: z.optional(z.coerce.boolean()),
  maxPriceImpact: z.optional(z.coerce.number()),
  isGaslessTx: z.boolean().default(false),
  permitData: z.optional(
    z.object({
      permit: z.object({
        v: z.number().positive().max(255),
        r: z
          .string()
          .length(66)
          .transform((owner) => owner as Hex),
        s: z
          .string()
          .length(66)
          .transform((owner) => owner as Hex),
      }),
      domain: z.object({
        name: z.string(),
        chainId: z.number().positive(),
        verifyingContract: z
          .string()
          .transform((contract) => contract as Address),
        version: z.string(),
      }),
      message: z.object({
        owner: z.string().transform((owner) => owner as Address),
        spender: z.string().transform((spender) => spender as Address),
        value: zBigInt,
        nonce: zBigInt,
        deadline: zBigInt,
      }),
    }),
  ),
  liquidityProviders: z.optional(z.array(z.nativeEnum(LiquidityProviders))),
})
