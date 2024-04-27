export enum SDKModule {
  SWAP_QUERY = 'SWAP_QUERY',
  POOL = 'POOL',
}

export class iZiSwapError extends Error {
  code: string
  module: SDKModule
  constructor(module: SDKModule, code: string, msg = '') {
    super(msg)
    this.code = code
    this.module = module
  }
}
