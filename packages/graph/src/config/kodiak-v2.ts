import { ChainId } from '../chain/index.js'

const KODIAK_V2_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type KodiakV2ChainId = (typeof KODIAK_V2_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V2_INIT_CODE_HASH: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]:
      '0x0489c85ed300c1a9636d09ada5e1bea0e331f778464d45f24cb365c92cafbcb5',
    [ChainId.BERACHAIN_CARTIO]:
      '0x190cc7bdd70507a793b76d7bc2bf03e1866989ca7881812e0e1947b23e099534',
    [ChainId.BERACHAIN]:
      '0x190cc7bdd70507a793b76d7bc2bf03e1866989ca7881812e0e1947b23e099534',
  }

export const KODIAK_V2_FACTORY_ADDRESS: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]: '0xb08Bfed214ba87d5d5D07B7DA573010016C44488',
    [ChainId.BERACHAIN_CARTIO]: '0xAF27D52B6b6799B001F0Cd12391911bA63D78CB2',
    [ChainId.BERACHAIN]: '0x5e705e184d233ff2a7cb1553793464a9d0c3028f',
  }
