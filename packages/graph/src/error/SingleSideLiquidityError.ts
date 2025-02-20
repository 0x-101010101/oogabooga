export default class SingleSideLiquidity extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
