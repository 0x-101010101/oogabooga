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
  [ChainId.BERACHAIN]: '0x5172959c5b0AC75d394D29DB3BdB0bdB09167601',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe', // this is the ob executor address
  [ChainId.HYPER_EVM]: '0x1C8F20BE26EB6af2a20c2E717353331e4A73A3d5', // 0xC857f0a72Ef35300D8A5E9F1366de025B9CBe53e
} as const
