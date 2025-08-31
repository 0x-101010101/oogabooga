import type { Address } from 'viem'
import LockedPoolError from '../../error/LockedPoolError'
import LowLiquidityError from '../../error/LowLiquidityError'
import { routeGasEstimates } from '../../router'
import { RPool } from '../RPool'
import type { RToken } from '../types'

export type ObricState = {
  reserveX: bigint
  reserveY: bigint
  currentXK: bigint
  K: bigint
  feeMillionth: bigint
  multMaxAge: bigint
  multUpdateTime: bigint
  isLocked: boolean
}

export class ObricRPool extends RPool {
  xK: bigint
  k: bigint
  multMaxAge: number
  multUpdateTime: number
  isLocked: boolean
  feeMillionth: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    xK: bigint,
    k: bigint,
    feeMillionth: bigint,
    multMaxAge: number,
    multUpdateTime: number,
    isLocked: boolean,
  ) {
    super(
      address,
      token0,
      token1,
      Number(feeMillionth) / 1_000_000,
      reserve0,
      reserve1,
      undefined,
      routeGasEstimates.OBRIC_BUY,
      routeGasEstimates.OBRIC_SELL,
    )
    this.xK = xK
    this.k = k
    this.multMaxAge = multMaxAge
    this.multUpdateTime = multUpdateTime
    this.isLocked = isLocked
    this.feeMillionth = feeMillionth
  }

  updateState(state: ObricState) {
    this.reserve0 = state.reserveX
    this.reserve1 = state.reserveY
    this.xK = state.currentXK
    this.k = state.K
    this.feeMillionth = state.feeMillionth
    this.multMaxAge = Number(state.multMaxAge)
    this.multUpdateTime = Number(state.multUpdateTime)
    this.isLocked = state.isLocked
  }

  private isPriceOld() {
    return Date.now() / 1000 - this.multUpdateTime > this.multMaxAge
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.isPriceOld() || this.isLocked) {
      throw new LockedPoolError(this.uniqueID(), 'Obric: pool locked')
    }

    const amountInB = BigInt(Math.floor(amountIn))
    const yK = this.k / this.xK

    const currentLK = direction ? this.xK : yK
    const currentRK = direction ? yK : this.xK

    const newLK = currentLK + amountInB
    const newRK = this.k / newLK

    const outputBeforeFeeR = currentRK - newRK
    const currentR = direction ? this.reserve1 : this.reserve0

    if (outputBeforeFeeR > currentR) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Obric: Insufficient liquidity',
      )
    }

    const feeR = (outputBeforeFeeR * this.feeMillionth) / 1_000_000n
    const outputR = outputBeforeFeeR - feeR

    return {
      out: Number(outputR),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.isPriceOld() || this.isLocked) {
      throw new LockedPoolError(this.uniqueID(), 'Obric: pool locked')
    }

    const amountOutB = BigInt(Math.floor(amountOut))
    const outputPlusFee =
      (amountOutB * 1_000_000n) / (1_000_000n - this.feeMillionth)
    const currentYK = this.k / this.xK

    const currentLK = direction ? this.xK : currentYK
    const currentRK = direction ? currentYK : this.xK

    const newRK = currentRK - outputPlusFee
    const newLK = this.k / newRK

    const inputAmt = newLK - currentLK
    const currentR = direction ? this.reserve1 : this.reserve0

    if (amountOutB > currentR) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Obric: Insufficient liquidity',
      )
    }

    return {
      inp: Number(inputAmt),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const x = Number(this.xK)
    const k = Number(this.k)
    const y = k / x

    return direction ? y / x : x / y
  }

  override uniqueID(): string {
    return `obric-${this.address}`
  }
}
