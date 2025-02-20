import type {
  HoneySwapPoolCode,
  HoneySwapPoolCodeV2,
  LiquidityProviders,
} from '@oogabooga/graph'
import type { Address } from 'abitype'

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
