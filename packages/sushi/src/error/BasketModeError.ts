export default class BasketModeError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
