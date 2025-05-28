import type {
  HoneySwapPoolCode,
  HoneySwapPoolCodeV2,
  LiquidityProviders,
} from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address, Hex } from 'viem'

export type FactoryHoneySwap = {
  honeyFactory: Address
  honey: Address
  provider: LiquidityProviders
}

export type FactoryHoneySwapV2 = {
  honeyFactory: Address
  honey: Address
  provider: LiquidityProviders
} & { pythBaseEndpoint: string; pythRetryInterval: number }

type HoneySwapPool<TVersion> = {
  collateralVault: Address
  poolCode: TVersion
  latestReserveBlock: number
}

export type HoneySwapPoolV1 = HoneySwapPool<HoneySwapPoolCode>
export type HoneySwapPoolV2 = HoneySwapPool<HoneySwapPoolCodeV2>

export type AssetCap = Record<
  string,
  {
    relativeCap: bigint
    refCollateral: Address
    balance: bigint
    refBalance: bigint
  }
>

export type HoneySwapV2PoolState = {
  address: Address
  token0: RToken
  token1: RToken
  mintFee: number
  redeemFee: number
  reserve0: bigint
  reserve1: bigint
  isBasketModeMint: boolean
  isBasketModeRedeem: boolean
  cappedGlobalMint: boolean
  cappedGlobalRedeem: boolean
  cappedRelative: boolean
  assetRelativeCaps: AssetCap
}

export type HoneySwapV2State = {
  collateralVault: Address
  poolCode: HoneySwapV2PoolState
  latestReserveBlock: number
  feedId: Hex
}
