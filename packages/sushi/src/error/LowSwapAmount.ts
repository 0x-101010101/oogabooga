/**
 * Error for when the swap amount is too low causing 0 input/output
 */
export default class InsufficientSwapAmount extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
