import { ChainId } from '../chain/index.js'

const HYPERBEAT_STABLE_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type HyperBeatStableChainId =
  (typeof HYPERBEAT_STABLE_SUPPORTED_CHAIN_IDS)[number]

export const HYPERBEAT_STABLE_DEPOSIT_VAULT_ADDRESS: Record<
  HyperBeatStableChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0xbE8A4f1a312b94A712F8E5367B02ae6E378E6F19',
}

export const HYPERBEAT_STABLE_REDEMPTION_VAULT_ADDRESS: Record<
  HyperBeatStableChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0xC898a5cbDb81F260bd5306D9F9B9A893D0FdF042',
}
