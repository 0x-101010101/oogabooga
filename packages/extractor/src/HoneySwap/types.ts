import type { Address } from 'abitype'
import type {
  HoneySwapPoolCode,
  HoneySwapPoolCodeV2,
  LiquidityProviders,
} from 'sushi'

export type FactoryHoneySwap = {
  honeyFactory: Address
  honey: Address
  provider: LiquidityProviders
}

type HoneySwapPool<TVersion> = {
  collateralVault: Address
  poolCode: TVersion
  latestReserveBlock: number
}

export type HoneySwapPoolV1 = HoneySwapPool<HoneySwapPoolCode>
export type HoneySwapPoolV2 = HoneySwapPool<HoneySwapPoolCodeV2>

export type HoneyFactoryState = {
  assets: Address[]
  collateral: Map<Address, boolean>
  weights: Map<Address, bigint>
  prices: Map<Address, number>
}
