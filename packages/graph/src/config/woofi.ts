import { ChainId } from '../chain/index.js'

const WOOFI_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const

export type WoofiChainId = (typeof WOOFI_SUPPORTED_CHAIN_IDS)[number]

export const WOOFI_ROUTER_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
  [ChainId.HYPER_EVM]: '0x4c4AF8DBc524681930a27b2F1Af5bcC8062E6fB7',
}

export const WOOFI_QUOTE_TOKEN_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x549943e04f40284185054145c6E4e9568C1D3241',
  [ChainId.HYPER_EVM]: '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
}

export const WOOFI_POOL_ADDRESS: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x5520385bFcf07Ec87C4c53A7d8d65595Dff69FA4',
  [ChainId.HYPER_EVM]: '0x5520385bFcf07Ec87C4c53A7d8d65595Dff69FA4',
}

export const WOOFI_FEE_RECEIVER: Record<WoofiChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
  [ChainId.HYPER_EVM]: '0x1B6Fa7702Db72F1F11BE1f4cCB9C5523e87f84E3',
}

export const WOOFI_FEE_API_ENDPOINT: Record<WoofiChainId, string> = {
  [ChainId.BERACHAIN]:
    'https://api.woofi.com/integration/pool_states?network=berachain',
  [ChainId.HYPER_EVM]:
    'https://api.woofi.com/integration/pool_states?network=hyperevm',
}
