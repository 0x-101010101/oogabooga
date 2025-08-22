import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const PENDLE_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const

export type PendleSupportedChaindIds =
  (typeof PENDLE_SUPPORTED_CHAIN_IDS)[number]

export const PENDLE_MARKET_FACTORY_ADDRESS: Record<
  PendleSupportedChaindIds,
  Address
> = {
  [ChainId.BERACHAIN]: '0x8A09574b0401A856d89d1b583eE22E8cb0C5530B',
  [ChainId.HYPER_EVM]: '0x44A2DdF5339FfdE8c23AF4099a64Def59b11b128',
}

export const PENDLE_ROUTER_STATIC_ADDRESS: Record<
  PendleSupportedChaindIds,
  Address
> = {
  [ChainId.BERACHAIN]: '0x6813d43782395A1F2AAb42f39aeEDE03ac655e09',
  [ChainId.HYPER_EVM]: '0x6813d43782395A1F2AAb42f39aeEDE03ac655e09',
}
