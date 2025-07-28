export class KhypeError extends Error {
  constructor(poolId: string, message: string) {
    super(`[${poolId}] ${message}`)
  }
}
