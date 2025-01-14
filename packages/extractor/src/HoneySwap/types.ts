import type {
  HoneySwapPoolCode,
  HoneySwapPoolCodeV2,
  LiquidityProviders,
} from 'sushi'
import type { Address } from 'viem'

export type FactoryHoneySwap = {
  honeyFactory: Address
  honey: Address
  provider: LiquidityProviders
}

export type HoneySwapPoolV1 = {
  collateralVault: Address
  poolCode: HoneySwapPoolCode
  latestReserveBlock: number
}
export type HoneySwapPoolV2 = {
  collateralVault: Address
  poolCode: HoneySwapPoolCodeV2
  latestReserveBlock: number
}
