import type { Address, Hex } from 'viem'
import { ChainId } from '../chain/index.js'

const MEMESWAP_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type MemeSwapSupportedChainId =
  (typeof MEMESWAP_SUPPORTED_CHAIN_IDS)[number]

export const MEMESWAP_FACTORY_ADDRESS: Record<
  MemeSwapSupportedChainId,
  Address
> = {
  [ChainId.BERACHAIN]: '0x80DA434B49b4d3481aF81D58Eaa3817c888377d4',
}

export const MEMESWAP_INIT_HASH: Record<MemeSwapSupportedChainId, Hex> = {
  [ChainId.BERACHAIN]:
    '0xc8656f6279247b61cd17cb22c21cd36ea5b61058c7041c2b9c26debdca62c8c7',
}
