export class OpenStateError extends Error {
  constructor(poolId: string, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
