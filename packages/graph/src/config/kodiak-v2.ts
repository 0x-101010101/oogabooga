import { ChainId } from '../chain/index.js'

const KODIAK_V2_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
] as const

export type KodiakV2ChainId = (typeof KODIAK_V2_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V2_INIT_CODE_HASH: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN]:
      '0x190cc7bdd70507a793b76d7bc2bf03e1866989ca7881812e0e1947b23e099534',
    [ChainId.BERACHAIN_BEPOLIA]:
      '0x190cc7bdd70507a793b76d7bc2bf03e1866989ca7881812e0e1947b23e099534',
  }

export const KODIAK_V2_FACTORY_ADDRESS: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN]: '0x5e705e184d233ff2a7cb1553793464a9d0c3028f',
    [ChainId.BERACHAIN_BEPOLIA]: '0x5e705e184d233ff2a7cb1553793464a9d0c3028f',
  }
