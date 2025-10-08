import {
  ChainId,
  type ChainLiquidityProviders,
  type HoneySwapPoolCode,
  type HoneySwapPoolCodeV2,
} from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address, Hex } from 'viem'

export const HoneySwapSupportedChainIds = [ChainId.BERACHAIN] as const

export type HoneySwapSupportedChainIds =
  (typeof HoneySwapSupportedChainIds)[number]

export const HoneySwapV2SupportedChainIds = [ChainId.BERACHAIN] as const

export type HoneySwapV2SupportedChainIds =
  (typeof HoneySwapV2SupportedChainIds)[number]

export type FactoryHoneySwap = {
  honeyFactory: Address
  honey: Address
  provider: ChainLiquidityProviders<HoneySwapSupportedChainIds>
}

export type FactoryHoneySwapV2 = {
  honeyFactory: Address
  honey: Address
  provider: ChainLiquidityProviders<HoneySwapV2SupportedChainIds>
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
  totalShares: bigint
  expectedAssetsFromTotalShares: bigint
  actualAssetBalanceAtCustodyOrVault: bigint
  vaultSharesOfFactory: bigint
  collectedAssetFeesShares: bigint
}

export type HoneySwapV2State = {
  collateralVault: {
    vault: Address
    isCustodyVault: boolean
    custodyAddress: Address
  }
  poolCode: HoneySwapV2PoolState
  latestReserveBlock: number
  feedId: Hex
}

export type InvariantState = {
  totalShares: bigint
  expectedAssetsFromTotalShares: bigint
  actualAssetBalanceAtCustodyOrVault: bigint
  vaultSharesOfFactory: bigint
  collectedAssetFeesShares: bigint
}
