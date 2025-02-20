import { ChainId } from '@oogabooga/graph'
import type { Address, Chain } from 'viem'

export const SUPPORTED_CHAINS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const
export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]

export type BaseConfig = {
  oogaRewardsAddress: Address
  oogaStakedTokenAddress: Address
  oogaTokenAddress: Address
  obFeeVaultAddress: Address
  obFeeManager: Address
  feeCollector: Address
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
