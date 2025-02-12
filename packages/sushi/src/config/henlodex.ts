import { ChainId } from '../chain/index.js'

const HENLO_DEX_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type HenloDexChainId = (typeof HENLO_DEX_SUPPORTED_CHAIN_IDS)[number]

export const HENLO_DEX_FACTORY_ADDRESS: Record<HenloDexChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]: '0x7A962f6E45100b8cC560C7d2c248ec704623fb53',
  }

export const HENLO_DEX_INIT_CODE_HASH: Record<HenloDexChainId, `0x${string}`> =
  {
    [ChainId.BERACHAIN_BARTIO]:
      '0x01c6924fe49e311a25ea340075bef79b616d6a8a4374a42f34484bf0ae719821',
  }
