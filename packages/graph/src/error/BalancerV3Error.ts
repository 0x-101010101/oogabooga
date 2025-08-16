import type { Address } from 'viem'

export class BalancerV3Error extends Error {
  poolAddress: Address

  constructor(poolAddress: Address, message?: string) {
    super(message)
    this.name = 'BalancerV3Error'
    this.poolAddress = poolAddress
  }
}
