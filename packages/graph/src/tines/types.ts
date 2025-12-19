import { z, zAddress } from '@oogabooga/core/zod'

export enum PoolType {
  Wrap = 'Wrap',
  Bridge = 'Bridge',
  Classic = 'Classic',
  Concentrated = 'Concentrated',
  Stable = 'Stable',
  Curve = 'Curve',
  CurveStable = 'CurveStable',
  Unknown = 'Unknown',
  Izumi = 'Izumi',
  BondingCurve = 'BondingCurve',
  BondingCurveFloor = 'BondingCurveFloor',
  Vault4626 = 'Vault4626',
  Stablecoin = 'Stablecoin',
  WeightedPool = 'WeightedPool',
  ComposableStablePool = 'ComposableStablePool',
  FXPool = 'FXPool',
  PendlePTMarket = 'PendlePTMarket',
  IBera = 'IBera',
  BrownFi = 'BrownFi',
  BrownFiV2 = 'BrownFiV2',
  Nabla = 'Nabla',
  Valantis = 'Valantis',
  WooFi = 'WooFi',
  Khype = 'Khype',
  HyperBrick = 'HyperBrick',
  BoostedPool = 'BoostedPool',
  Burve = 'Burve',
  LHype = 'LHype',
  Blueberry = 'Blueberry',
  BoringVault = 'BoringVault',
  LiquidCore = 'LiquidCore',
}

export const rTokenSchema = z.object({
  name: z.string(),
  symbol: z.string(),
  address: zAddress,
  decimals: z.number(),
  chainId: z.union([z.number(), z.string(), z.undefined()]).optional(),
  tokenId: z.string().optional(),
})

export type RToken = z.infer<typeof rTokenSchema>

export const routeLegSchema = z.object({
  poolType: z.enum(PoolType),
  poolAddress: zAddress,
  uniqueId: z.string(),
  poolFee: z.number(),

  tokenFrom: rTokenSchema,
  tokenTo: rTokenSchema,

  assumedAmountIn: z.number(),
  assumedAmountOut: z.number(),

  swapPortion: z.number(),
  absolutePortion: z.number(),
})

export type RouteLeg = z.infer<typeof routeLegSchema>

export const routeStatus = {
  Success: 'Success',
  NoWay: 'NoWay',
  Partial: 'Partial',
} as const
export type RouteStatus = keyof typeof routeStatus

export const multiRouteSchema = z.object({
  status: z.enum(routeStatus),
  fromToken: rTokenSchema,
  toToken: rTokenSchema,
  primaryPrice: z.number().optional(),
  swapPrice: z.number().optional(),
  priceImpact: z.number().optional(),
  amountIn: z.number(),
  amountInBI: z.coerce.bigint(),
  amountOut: z.number(),
  amountOutBI: z.coerce.bigint(),
  legs: z.array(routeLegSchema),
  gasSpent: z.number(),
  totalAmountOut: z.number(),
  totalAmountOutBI: z.coerce.bigint(),
  flow: z.number(),
})

export type MultiRoute = z.infer<typeof multiRouteSchema>

export function NoWayMultiRoute(from: RToken, to: RToken) {
  return {
    status: 'NoWay',
    fromToken: from,
    toToken: to,
    amountIn: 0,
    amountInBI: 0n,
    amountOut: 0,
    amountOutBI: 0n,
    legs: [],
    gasSpent: 0,
    totalAmountOut: 0,
    totalAmountOutBI: 0n,
    primaryPrice: undefined,
    swapPrice: undefined,
    priceImpact: undefined,
    flow: 0,
  } satisfies MultiRoute
}
