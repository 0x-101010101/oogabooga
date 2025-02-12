import { ChainId } from '../chain/index.js'

const KODIAK_V3_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type KodiakV3ChainId = (typeof KODIAK_V3_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V3_INIT_CODE_HASH: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]:
      '0x945f1441b8ff07828f05880b3d67ebdd0962e5fb81cb8d7c32e9610e866ff219',
    [ChainId.BERACHAIN_CARTIO]:
      '0xd8e2091bc519b509176fc39aeb148cc8444418d3ce260820edc44e806c2c2339',
    [ChainId.BERACHAIN]:
      '0xd8e2091bc519b509176fc39aeb148cc8444418d3ce260820edc44e806c2c2339',
  }

export const KODIAK_V3_FACTORY_ADDRESS: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]: '0x217Cd80795EfCa5025d47023da5c03a24fA95356',
    [ChainId.BERACHAIN_CARTIO]: '0x7C084E7A4f6eD56828f0ab37124B7f3F502a6c77',
    [ChainId.BERACHAIN]: '0xD84CBf0B02636E7f53dB9E5e45A616E05d710990',
  }
