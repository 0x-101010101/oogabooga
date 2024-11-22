import type { Hex } from 'viem'

export class BalancerV2Error extends Error {
  constructor(poolId: Hex, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
