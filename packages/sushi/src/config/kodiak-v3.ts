import { ChainId } from '../chain/index.js'

const KODIAK_V3_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
] as const

export type KodiakV3ChainId = (typeof KODIAK_V3_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V3_INIT_CODE_HASH: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]:
      '0xf07b1c907a2c0ef72bd6d57c6479dae19af7bb51cb52d1a2217b5e630c265dab',
    [ChainId.BERACHAIN_BARTIO]:
      '0x945f1441b8ff07828f05880b3d67ebdd0962e5fb81cb8d7c32e9610e866ff219',
    [ChainId.BERACHAIN_CARTIO]:
      '0xd8e2091bc519b509176fc39aeb148cc8444418d3ce260820edc44e806c2c2339',
  }

export const KODIAK_V3_FACTORY_ADDRESS: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]: '0xEbe56eE8F875bcEE1C3bAe77974522AC92C6c693',
    [ChainId.BERACHAIN_BARTIO]: '0x217Cd80795EfCa5025d47023da5c03a24fA95356',
    [ChainId.BERACHAIN_CARTIO]: '0x7C084E7A4f6eD56828f0ab37124B7f3F502a6c77',
  }
