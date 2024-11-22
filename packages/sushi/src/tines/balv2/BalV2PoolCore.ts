import invariant from 'tiny-invariant'
import type { Address, Hex } from 'viem'
import type { RToken } from '../RPool'

export type BalV2PoolConstructorParams = {
  vault: Address
  tokens: RToken[]
  poolId: Hex
  fee: number
  reserves: bigint[]
}

export abstract class BalV2PoolCore {
  currentFlow: number[]
  readonly vault: Address
  tokens: RToken[]
  poolId: Hex
  fee: number
  reserves: bigint[]

  constructor(params: BalV2PoolConstructorParams) {
    this.vault = params.vault
    this.tokens = params.tokens
    this.reserves = params.reserves
    this.fee = params.fee
    this.poolId = params.poolId

    this.currentFlow = this.reserves.map(() => 0)
  }

  static downScaleFee(fee: number): number {
    return fee / 10 ** 18
  }

  static scaleFee(fee: number): number {
    return fee * 10 ** 18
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

  applyReserveDelta(index: number, delta: bigint) {
    invariant(
      index < this.reserves.length,
      'BalV2PoolCore.applyReserveDelta: invalid index',
    )

    this.reserves[index]! += delta
  }

  currentReserves(): bigint[] {
    invariant(
      this.reserves.length === this.tokens.length,
      'BalV2PoolCore.applyReserveChange: invalid state',
    )
    const currentReserves = new Array<bigint>()

    for (let i = 0; i < this.reserves.length; ++i) {
      currentReserves.push(
        this.reserves[i]! + BigInt(Math.round(this.currentFlow[i]!)),
      )
    }

    return currentReserves
  }

  currentReserve(idx: number): bigint {
    const currentReserves = this.currentReserves()

    invariant(idx < currentReserves.length, 'Index out of bounds')

    return currentReserves[idx]!
  }

  updateCore(params: BalV2PoolConstructorParams) {
    this.reserves = params.reserves
    this.fee = params.fee
  }

  updateFee(fee: number) {
    this.fee = fee
  }

  cleanTmpData() {
    this.currentFlow = this.reserves.map(() => 0)
  }
}
