import { ChainId } from '../chain/index.js'

const LHYPE_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type LhypeChainId = (typeof LHYPE_SUPPORTED_CHAIN_IDS)[number]

export const LHYPE_DEPOSITOR_ADDRESS =
  '0x6e358dd1204c3fb1D24e569DF0899f48faBE5337'
export const LHYPE_TELLER_ADDRESS = '0xFd83C1ca0c04e096d129275126fade1dC45BF4F0'
export const LHYPE_ACCOUNTANT_ADDRESS =
  '0xcE621a3CA6F72706678cFF0572ae8d15e5F001c3'
