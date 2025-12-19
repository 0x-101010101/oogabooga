import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const LIQUID_CORE_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type LiquidCoreChainId = (typeof LIQUID_CORE_SUPPORTED_CHAIN_IDS)[number]

/**
 * Whitelist of LiquidCore pool addresses per chain
 */
export const LIQUID_CORE_POOL_WHITELIST: Record<
  LiquidCoreChainId,
  readonly Address[]
> = {
  [ChainId.HYPER_EVM]: [
    '0xA7478A5ff7cB27A8008D6D90785db10223bc6087',
    '0xD3994A6CF46cA91536376f89aCDadf92eD289a9F',
  ] as const,
}

export function isSupportedLiquidCoreChainid(
  chainId: number,
): chainId is LiquidCoreChainId {
  return LIQUID_CORE_SUPPORTED_CHAIN_IDS.includes(chainId as LiquidCoreChainId)
}

/**
 * Checks if a pool address is in the whitelist for the given chain
 */
export function isWhitelistedLiquidCorePool(
  chainId: LiquidCoreChainId,
  poolAddress: Address,
): boolean {
  return LIQUID_CORE_POOL_WHITELIST[chainId].includes(
    poolAddress as Address,
  ) as boolean
}
