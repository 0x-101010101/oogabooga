import { ChainId } from '../chain/index.js'

export const ALGEBRA_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

export type AlgebraChainId = (typeof ALGEBRA_SUPPORTED_CHAIN_IDS)[number]

export const ALGEBRA_FACTORY_ADDRESS: Record<AlgebraChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_ARTIO]: '0x8beB40EB8e2441c0f3B959Ff2D35bb6746825620',
  [ChainId.BERACHAIN_BARTIO]: '0xFc7e62A176d6A89a5121A17C361b2c2F00872E69',
}
