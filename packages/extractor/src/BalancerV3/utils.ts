import { isAddressEqual } from 'viem'
import type { BalV3WeightedPoolState } from './types'

export function findTokenIndex(
  poolTracker: BalV3WeightedPoolState,
  token: `0x${string}`,
): number {
  return poolTracker.tokens.findIndex((t) => isAddressEqual(t.address, token))
}
