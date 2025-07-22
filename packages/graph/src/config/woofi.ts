import { ChainId } from '../chain/index.js'

const WOOFI_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type WoofiChainId = (typeof WOOFI_SUPPORTED_CHAIN_IDS)[number]

export const WOOFI_ROUTER_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
}

export const WOOFI_ORACLE_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x2A375567f5E13F6bd74fDa7627Df3b1Af6BfA5a6',
}

export const WOOFI_INTEGRATION_HELPER_ADDRESS: Record<
  WoofiChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x14B435b68e031226ACc4d328a69e294686C3176e',
}

export const WOOFI_QUOTE_TOKEN_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x549943e04f40284185054145c6E4e9568C1D3241',
}

export const WOOFI_POOL_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x5520385bFcf07Ec87C4c53A7d8d65595Dff69FA4',
}
