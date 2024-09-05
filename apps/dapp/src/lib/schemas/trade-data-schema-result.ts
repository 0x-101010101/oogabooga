import { Address as zAddress } from 'abitype/zod'
import type { Hex } from 'viem'
import { z } from 'zod'
import { zBigInt } from '../utils'

const AddressSchema = zAddress

const hexPattern = /^0x[a-fA-F0-9]+$/
const HexSchema = z
  .string()
  .regex(hexPattern, { message: 'Invalid Hex format' })
  .transform((val) => val as Hex)

export const LiquidityProvidersSchema = z.array(z.string())
export const TradeTokenSchema = z.object({
  address: AddressSchema,
  decimals: z.number(),
  name: z.string(),
  symbol: z.string(),
})

export const RouteSchema = z.object({
  poolAddress: z.string(),
  poolType: z.string(),
  poolName: z.string(),
  poolFee: z.number(),
  tokenFrom: z.number(),
  tokenTo: z.number(),
  share: z.number(),
  assumedAmountIn: zBigInt,
  assumedAmountOut: zBigInt,
  liquidityProvider: z.string(),
})

export const RouterArgsSchema = z.object({
  swapTokenInfo: z.object({
    inputToken: AddressSchema,
    inputAmount: zBigInt,
    outputToken: AddressSchema,
    outputQuote: zBigInt,
    outputMin: zBigInt,
    outputReceiver: AddressSchema,
  }),
  pathDefinition: HexSchema,
  executor: AddressSchema,
  referralCode: z.number(),
  txdata: HexSchema,
  value: zBigInt.optional(),
})

export const CompetitorSchema = z.object({
  source: z.string(),
  amountOut: zBigInt,
})

export const TradeDataSchema = z.object({
  status: z.literal('Success'),
  tokens: z.array(TradeTokenSchema),
  tokenFrom: z.number(),
  tokenTo: z.number(),
  primaryPrice: z.number(),
  swapPrice: z.number(),
  priceImpact: z.number(),
  amountIn: zBigInt,
  assumedAmountOut: zBigInt,
  competitors: z.array(CompetitorSchema),
  amountOutFee: zBigInt,
  gasSpent: zBigInt,
  route: z.array(RouteSchema),
  hasExecutionArgs: z.coerce.boolean(),
  routerAddr: AddressSchema.optional(),
  routerArgs: RouterArgsSchema.optional(),
})

export const TradeDataSchemaResult = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('NoWay'),
  }),
  TradeDataSchema,
])
