export class HyperBeatError extends Error {
  constructor(poolId: string, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
