export class BasketModeError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}

export class GlobalCapError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}

export class RelativeCapError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}

export class InsufficientAssetsErrorError extends Error {
  constructor(poolIdentifier: string, message: string) {
    super(`[${poolIdentifier}] ${message}`)
  }
}
