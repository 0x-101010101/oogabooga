import invariant from 'tiny-invariant'
import type { Address, Hex } from 'viem'
import type { RToken } from '../RPool'

export abstract class BalV2PoolCore {
  currentFlow: number[]
  reserves: bigint[]

  constructor(
    readonly vault: Address,
    readonly tokens: RToken[],
    readonly poolId: Hex,
    readonly fee: number,
    reserves: bigint[],
  ) {
    this.vault = vault
    this.tokens = tokens
    this.reserves = reserves
    this.poolId = poolId
    this.fee = fee

    this.currentFlow = reserves.map(() => 0)
  }

  // abstract calcOutDiff(inpDiff: number, from: number, to: number): number
  // abstract calcCurrentPriceWithoutFee(from: number, to: number): number

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'BalV2PoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  cleanTmpData() {
    this.currentFlow = this.reserves.map(() => 0)
  }
}
