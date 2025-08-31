import { logger } from '@oogabooga/core/logger'
import { getAddress } from 'viem'
import { ERC4626RPool, ERC4626SupportedDirection } from '../ERC4626RPool'
import type { RToken } from '../types'

const TYPICAL_SWAP_GAS_COST = 86_000

export class WeBeraRPool extends ERC4626RPool {
  constructor(
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
  ) {
    super(
      // address of the vault
      getAddress(token1.address),
      token0,
      token1,
      reserve0,
      reserve1,
      TYPICAL_SWAP_GAS_COST,
      TYPICAL_SWAP_GAS_COST,
      ERC4626SupportedDirection.BOTH,
    )
  }

  override uniqueID(): string {
    return `webera-${this.address}`
  }

  addReserves(res0Delta: bigint, res1Delta: bigint): boolean {
    const updatedRes1 = this.reserve0 + res0Delta
    const updatedRes0 = this.reserve1 + res1Delta
    if (updatedRes0 < 0n || updatedRes1 < 0n) {
      logger.info('WeBeraRPool: adding negative reserves', {
        address: this.address,
        token0Addr: this.token0.address,
        token0: this.token0.symbol,
        token1Addr: this.token1.address,
        currRes0: this.reserve0,
        addRes0: res0Delta,
        currRes1: this.reserve1,
        addRes1: res1Delta,
      })
      return false
    }
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  static from(
    token0: RToken,
    token1: RToken,
    totalIdleAssets: bigint,
    totalOutstandingDebt: bigint,
    shareSupply: bigint,
  ): WeBeraRPool {
    return new WeBeraRPool(
      token0,
      token1,
      totalIdleAssets + totalOutstandingDebt,
      shareSupply,
    )
  }
}
