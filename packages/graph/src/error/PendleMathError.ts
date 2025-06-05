export default class PendleMathError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
