import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const CURVE_STABLE_SUPPORTED_CHAIN_IDS = [
  ChainId.HYPER_EVM,
  ChainId.MONAD,
] as const

export type CurveStableSupportedChainIds =
  (typeof CURVE_STABLE_SUPPORTED_CHAIN_IDS)[number]

export const CURVE_STABLE_POOL_FACTORY_ADDRESS: Record<
  CurveStableSupportedChainIds,
  Address
> = {
  [ChainId.HYPER_EVM]: '0x604388Bb1159AFd21eB5191cE22b4DeCdEE2Ae22',
  [ChainId.MONAD]: '0x8271e06E5887FE5ba05234f5315c19f3Ec90E8aD',
}
