import type { Address } from 'viem'
import { ChainId } from '../chain'

const OB_READER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
  ChainId.HYPER_EVM,
] as const

export type OBReaderChainId = (typeof OB_READER_SUPPORTED_CHAIN_IDS)[number]

export const isOBReaderSupportedChainId = (
  chainId: number,
): chainId is OBReaderChainId =>
  OB_READER_SUPPORTED_CHAIN_IDS.includes(chainId as OBReaderChainId)

export const OB_READER_ADDRESS: Record<OBReaderChainId, Address> = {
  [ChainId.BERACHAIN]: '0x062a2b0eea575f659a1aaf18c1df5d93e0528245', // this is the ob executor address
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe', // this is the ob executor address
  [ChainId.HYPER_EVM]: '0x8ebF0379867a348FCA5C9fAA241687F8b23D6FB7',
} as const
