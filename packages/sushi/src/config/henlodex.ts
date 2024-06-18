import { ChainId } from '../chain/index.js'

export const HENLO_DEX_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

export type HenloDexChainId = (typeof HENLO_DEX_SUPPORTED_CHAIN_IDS)[number]

export const HENLO_DEX_FACTORY_ADDRESS: Record<HenloDexChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]: '0x5C4cDd0160c0CB4C606365dD98783064335A9ce0',
    [ChainId.BERACHAIN_BARTIO]: '0x2f795195bae7E61E848ffC87ba7f6ae1A06c0527',
  }

export const HENLO_DEX_INIT_CODE_HASH: Record<HenloDexChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]:
      '0xba357f70bac08f1e0258902ce719ae84169140989ed29b6ff8d9e8e7202ccfbc',
    [ChainId.BERACHAIN_BARTIO]:
      '0x5c37f242e566172d138bd3881dd0d7135cf5b149c11e8f180f609123a9d3c667',
  }
