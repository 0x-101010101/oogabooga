import type { Hex } from 'viem'

export class NablaError extends Error {
  constructor(poolId: Hex, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
