export class ValantisError extends Error {
  constructor(poolId: string, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
