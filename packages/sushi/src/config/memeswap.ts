import type { Address, Hex } from 'viem'
import { ChainId } from '../chain/index.js'

const MEMESWAP_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN,
] as const

export type MemeSwapSupportedChainId =
  (typeof MEMESWAP_SUPPORTED_CHAIN_IDS)[number]

export const MEMESWAP_FACTORY_ADDRESS: Record<
  MemeSwapSupportedChainId,
  Address
> = {
  [ChainId.BERACHAIN_BARTIO]: '0xF9Bd34d8e9927D8352e79DBee1992ff3e515D4D5',
  [ChainId.BERACHAIN]: '0x80DA434B49b4d3481aF81D58Eaa3817c888377d4',
}

export const MEMESWAP_INIT_HASH: Record<MemeSwapSupportedChainId, Hex> = {
  [ChainId.BERACHAIN_BARTIO]:
    '0xfc50e21a00706a804d873a16e8f0cad87e64b8dcbfc54ac74208bb0d9c16b100',
  [ChainId.BERACHAIN]:
    '0xc8656f6279247b61cd17cb22c21cd36ea5b61058c7041c2b9c26debdca62c8c7',
}
