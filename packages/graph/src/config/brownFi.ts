import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const BROWNFI_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type BrownFiChainId = (typeof BROWNFI_SUPPORTED_CHAIN_IDS)[number]

export const BROWNFI_FACTORY_ADDRESS: Record<BrownFiChainId, Address> = {
  [ChainId.BERACHAIN]: '0xb077EA75Bf218bf028AcEEBe61AEA4c4Ad85f62c',
}

export const BROWNFI_ROUTER_ADDRESSES: Record<BrownFiChainId, Address> = {
  [ChainId.BERACHAIN]: '0x79d95C5e6225f8B13AAeE43550232df7f357b208',
}

export type BrownFiSupportedChainId =
  (typeof BROWNFI_SUPPORTED_CHAIN_IDS)[number]

export const isSupportedBrownFiChainid = (
  chainId: number,
): chainId is BrownFiSupportedChainId => {
  return BROWNFI_SUPPORTED_CHAIN_IDS.includes(
    chainId as BrownFiSupportedChainId,
  )
}
