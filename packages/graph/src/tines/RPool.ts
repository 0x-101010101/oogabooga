import { z, zAddress } from '@oogabooga/core/zod'
import type { Address } from 'viem'

export const TYPICAL_SWAP_GAS_COST = 63_000
export const TYPICAL_MINIMAL_LIQUIDITY = 1000

export const rTokenSchema = z.object({
  name: z.string(),
  symbol: z.string(),
  address: zAddress,
  decimals: z.number(),
  chainId: z.union([z.number(), z.string(), z.undefined()]),
  tokenId: z.string().optional(),
})

export type RToken = z.infer<typeof rTokenSchema>

export function setTokenId(...tokens: RToken[]) {
  tokens.forEach((t) => {
    if (!t.tokenId) t.tokenId = `${t.address || ''}_${t.chainId}`
  })
}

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
}

export abstract class RPool {
  readonly address: Address
  token0: RToken
  token1: RToken
  readonly fee: number
  reserve0: bigint
  reserve1: bigint
  // flow0: number = 0
  // flow1: number = 0
  // gasSpent: number = 0
  readonly minLiquidity: number
  // readonly swapGasCost: number
  readonly swapGasCostBuy: number
  readonly swapGasCostSell: number

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    minLiquidity = TYPICAL_MINIMAL_LIQUIDITY,
    // swapGasCost = TYPICAL_SWAP_GAS_COST,
    swapGasCostBuy = TYPICAL_SWAP_GAS_COST,
    swapGasCostSell = TYPICAL_SWAP_GAS_COST,
  ) {
    this.address = address || '0x'
    this.token0 = token0
    this.token1 = token1
    if (token0 && token1) {
      // exception just for deserialization - tokenId should be set after
      setTokenId(this.token0, this.token1)
    }
    this.fee = fee
    this.minLiquidity = minLiquidity
    // this.swapGasCost = swapGasCost
    this.swapGasCostBuy = swapGasCostBuy
    this.swapGasCostSell = swapGasCostSell
    this.reserve0 = reserve0
    this.reserve1 = reserve1
  }

  updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve1 = res1
  }
  getReserve0() {
    return this.reserve0
  }
  getReserve1() {
    return this.reserve1
  }

  // Returns [<output amount>, <gas consumption estimation>]
  // Should throw if the rest of liquidity is lesser than minLiquidity
  abstract calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number }
  abstract calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number }
  abstract calcCurrentPriceWithoutFee(direction: boolean): number

  // Should return real output, as close to the pool as possible. With rounding. No exceptions
  calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  // For multitoken pools
  setCurrentFlow(_flow0: number, _flow1: number, _gas: number) {}

  // For multitoken pools
  cleanTmpData() {}

  // precision of calcOutByIn
  granularity0() {
    return 1
  }
  granularity1() {
    return 1
  }

  alwaysAppropriateForPricing(): boolean {
    return false
  }

  // not so easy for multitoken pools
  uniqueID(): string {
    return this.address
  }

  poolType(): PoolType {
    return PoolType.Unknown
  }
}
