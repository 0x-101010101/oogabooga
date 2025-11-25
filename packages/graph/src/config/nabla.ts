import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const NABLA_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.MONAD,
] as const

export type NablaSupportedChainIds = (typeof NABLA_SUPPORTED_CHAIN_IDS)[number]

export const NABLA_PORTAL_ADDRESS: Record<NablaSupportedChainIds, Address> = {
  [ChainId.BERACHAIN]: '0x1F917Fe724F186a1fFA7744A73afed18C335b9eC',
  [ChainId.HYPER_EVM]: '0x45a2C9FBc307A13c2737Cef9e00C1555c2F8C948',
  [ChainId.MONAD]: '0x8955C84452F6686Ff61E60b2a4b125Ae3171BB08',
}
