import { ChainId } from '@oogabooga/graph'
import type { Address, Chain } from 'viem'

export const SUPPORTED_CHAINS = [ChainId.BERACHAIN] as const
export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]
export const isConfigManagerSupportedChainId = (
  chainId: number,
): chainId is SupportedChainId =>
  SUPPORTED_CHAINS.includes(chainId as SupportedChainId)

export type BaseConfig = {
  oogaRewardsAddress: Address
  oogaStakedTokenAddress: Address
  oogaTokenAddress: Address
  obFeeVaultAddress: Address
  obFeeManager: Address
  feeCollector: Address
  cycleDurationDays: number
  genesisCycleStartTime: number
}

export type GlobalConfig = {
  tradingCompetitionContractDomain: {
    chain: Chain
    contract: Address
  }
  tradingCompetitionStartingBalance: Record<
    'Default' | 'GudBera' | 'SuperBera',
    bigint
  >
}
