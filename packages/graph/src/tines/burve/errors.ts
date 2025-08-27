export class BurveError extends Error {
  constructor(UUID: string, message: string) {
    super(`[${UUID}] ${message}`)
  }
}

export class SwapPastBounds extends BurveError {
  constructor(UUID: string, message?: string) {
    super(UUID, message || '')
    this.name = 'SwapPastBounds'
  }
}

export class MinSwapAmount extends BurveError {
  constructor(UUID: string, message?: string) {
    super(UUID, message || '')
    this.name = 'MinSwapAmount'
  }
}

export class TooSmallError extends BurveError {
  constructor(UUID: string, message?: string) {
    super(UUID, message || '')
    this.name = 'TooSmallError'
  }
}

export class VTooSmallError extends BurveError {
  constructor(message?: string) {
    super('Value static class', message || '')
    this.name = 'VTooSmallError'
  }
}

export class BurveVaultError extends BurveError {
  constructor(UUID: string, message?: string) {
    super(UUID, message || '')
    this.name = 'BurveVaultError'
  }
}
