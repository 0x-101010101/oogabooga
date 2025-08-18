import { ChainId } from '../chain/index.js'

const HYPERBRICK_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type HyperBrickChainId = (typeof HYPERBRICK_SUPPORTED_CHAIN_IDS)[number]

export const HPERBRICK_FACTORY_ADDRESS: Record<
  HyperBrickChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x4A1EFb00B4Ad1751FC870C6125d917C3f1586600',
}

export const HPERBRICK_ROUTER_ADDRESS: Record<
  HyperBrickChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x4044e34336e41B9653931C4E0717587837993cA2',
}

export const HYRBRICK_PAIR_IMPLEMENTATION_ADDRESS: Record<
  HyperBrickChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x984769768D4cbbc58c45ce7bFc0b22a4650236BD',
}

export const HYBRICK_BIN_STEPS = [1, 2, 5, 10, 15, 20, 25, 50, 100]
export const HYPERBRICK_BIN_THRESHOLD = 298n
