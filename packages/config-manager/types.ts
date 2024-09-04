import { ChainId } from 'sushi'
import type { Address } from 'viem'

export const SUPPORTED_CHAINS = [ChainId.BERACHAIN_BARTIO] as const
export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]

export type BaseConfig = {
  oogaRewardsAddress: Address
  oogaStakedTokenAddress: Address
  oogaTokenAddress: Address
  obFeeVaultAddress: Address
  routerGraphUrl: string
  obRouterGraphUrl: string
}

export type NodeEnv = 'production' | 'development'
