import { ChainId } from '../chain/index.js'

const KODIAK_V3_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
] as const

export type KodiakV3ChainId = (typeof KODIAK_V3_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V3_INIT_CODE_HASH: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN]:
      '0xd8e2091bc519b509176fc39aeb148cc8444418d3ce260820edc44e806c2c2339',
    [ChainId.BERACHAIN_BEPOLIA]:
      '0xd8e2091bc519b509176fc39aeb148cc8444418d3ce260820edc44e806c2c2339',
  }

export const KODIAK_V3_FACTORY_ADDRESS: Record<KodiakV3ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN]: '0xD84CBf0B02636E7f53dB9E5e45A616E05d710990',
    [ChainId.BERACHAIN_BEPOLIA]: '0xD84CBf0B02636E7f53dB9E5e45A616E05d710990',
  }
