import invariant from 'tiny-invariant'
import type { Address, Hex } from 'viem'
import type { RToken } from '../RPool'

export type BalV2PoolConstructorParams = {
  vault: Address
  tokens: RToken[]
  poolId: Hex
  fee: bigint
  reserves: bigint[]
}

export abstract class BalV2PoolCore {
  currentFlow: number[]
  readonly vault: Address
  tokens: RToken[]
  poolId: Hex
  fee: bigint
  reserves: bigint[]

  constructor(params: BalV2PoolConstructorParams) {
    this.vault = params.vault
    this.tokens = params.tokens
    this.reserves = params.reserves
    this.fee = params.fee
    this.poolId = params.poolId

    this.currentFlow = this.reserves.map(() => 0)
  }

  static getPoolAddress(poolId: Hex): Address {
    return poolId.substring(0, 42) as Address
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'BalV2PoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  applyReserveDelta(indexes: number[], deltas: bigint[]) {
    for (let i = 0; i < indexes.length; i++) {
      const index = indexes[i]
      invariant(
        index < this.reserves.length,
        'BalV2PoolCore.applyReserveDelta: invalid index',
      )
      this.reserves[index]! += deltas[i]
    }
  }

  updateCore(params: BalV2PoolConstructorParams) {
    this.reserves = params.reserves
    this.fee = params.fee
  }

  updateReserves(reserves: bigint[]) {
    this.reserves = reserves
  }

  updateFee(fee: bigint) {
    this.fee = fee
  }

  cleanTmpData() {
    this.currentFlow = this.reserves.map(() => 0)
  }
}
