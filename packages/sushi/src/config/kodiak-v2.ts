import { ChainId } from '../chain/index.js'

export const KODIAK_V2_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

export type KodiakV2ChainId = (typeof KODIAK_V2_SUPPORTED_CHAIN_IDS)[number]

export const KODIAK_V2_INIT_CODE_HASH: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]:
      '0xfa745a9332004456c49d44e117e9750398a8e39b5bd0d2a32cce9eb26ce52b29',
    [ChainId.BERACHAIN_BARTIO]:
      '0x0489c85ed300c1a9636d09ada5e1bea0e331f778464d45f24cb365c92cafbcb5',
  }

export const KODIAK_V2_FACTORY_ADDRESS: Record<KodiakV2ChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_ARTIO]: '0xd46ddC7265ec9E4bD5CF8ed2424021801aA04b8A',
    [ChainId.BERACHAIN_BARTIO]: '0xb08Bfed214ba87d5d5D07B7DA573010016C44488',
  }
