import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const CURVE_V2_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM, ChainId.MONAD] as const

export type CurveV2SupportedChainIds =
  (typeof CURVE_V2_SUPPORTED_CHAIN_IDS)[number]

export const CURVE_TWO_CRYPTO_POOL_FACTORY_ADDRESS: Record<
  CurveV2SupportedChainIds,
  Address
> = {
  [ChainId.HYPER_EVM]: '0xc9Fe0C63Af9A39402e8a5514f9c43Af0322b665F',
  [ChainId.MONAD]: '0xe7FBd704B938cB8fe26313C3464D4b7B7348c88C',
}
