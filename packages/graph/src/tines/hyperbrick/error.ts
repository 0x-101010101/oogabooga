export class HyperBrickError extends Error {
  constructor(poolId: string, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
