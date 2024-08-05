import { ChainId } from '../chain/index.js'

export const GRAND_CONQUEST_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
] as const

export type GrandConquestChainId =
  (typeof GRAND_CONQUEST_SUPPORTED_CHAIN_IDS)[number]

export const Grand_Conquest_INIT_CODE_HASH: Record<
  GrandConquestChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]:
    '0xa64a16b34d470c8192af5b98313c56466ec62c033e3c65a1efffdae0c2f169f8',
}

export const GRAND_CONQUEST_FACTORY_ADDRESS: Record<
  GrandConquestChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0xBC6D3252c3EaCf4d842CD20bEdD25DEf8fbE2185',
}
