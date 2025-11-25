import { ChainId } from '@oogabooga/graph/chain'
import type { Address, Chain } from 'viem'

export const SUPPORTED_CHAINS = [ChainId.BERACHAIN] as const

export type SupportedChainId = (typeof SUPPORTED_CHAINS)[number]
export const isConfigManagerSupportedChainId = (
  chainId: number,
): chainId is SupportedChainId =>
  SUPPORTED_CHAINS.includes(chainId as SupportedChainId)

export const COMMON_CONFIG_SUPPORTED_CHAINS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.MONAD,
] as const
export type CommonConfigSupportedChainId =
  (typeof COMMON_CONFIG_SUPPORTED_CHAINS)[number]
export const isCommonConfigSupportedChainId = (
  chainId: number,
): chainId is CommonConfigSupportedChainId =>
  COMMON_CONFIG_SUPPORTED_CHAINS.includes(
    chainId as CommonConfigSupportedChainId,
  )

export const VOLUMIZER_SUPPORTED_CHAINS = [ChainId.HYPER_EVM] as const
export type VolumizerSupportedChainId =
  (typeof VOLUMIZER_SUPPORTED_CHAINS)[number]
export const isVolumizerSupportedChainId = (
  chainId: number,
): chainId is VolumizerSupportedChainId =>
  VOLUMIZER_SUPPORTED_CHAINS.includes(chainId as VolumizerSupportedChainId)

export type CommonConfig = {
  obFeeVault: Address
  obFeeManager: Address
  feeCollector: Address
}

export const FEE_RELAYER_SUPPORTED_CHAINS = [ChainId.HYPER_EVM] as const
export type FeeRelayerChainId = (typeof FEE_RELAYER_SUPPORTED_CHAINS)[number]
export const isFeeRelayerSupportedChainId = (
  chainId: number,
): chainId is FeeRelayerChainId =>
  FEE_RELAYER_SUPPORTED_CHAINS.includes(chainId as FeeRelayerChainId)

export type FeeRelayerConfig = {
  remoteFeeManager: Address
}

export type SourceChainConfig = {
  oogaRewardsAddress: Address
  oogaStakedTokenAddress: Address
  oogaTokenAddress: Address
  remoteFeeReceiver: Address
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
