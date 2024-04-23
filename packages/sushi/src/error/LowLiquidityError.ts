export default class LowLiquidityError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
