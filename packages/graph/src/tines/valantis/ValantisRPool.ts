import { type Address, getAddress } from 'viem'
import { routeGasEstimates } from '../../router'
import { RPool, type RToken } from '../RPool'

export const FEE_STEPS_BITWISE = [
  1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 6, 6, 7, 7, 8, 9, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10,
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 13, 16, 20, 23, 26, 30, 33,
  37, 40, 43, 47, 50, 53, 57, 60, 64, 67, 70, 74, 77, 80, 84, 87, 91, 94, 97,
  101, 104, 108, 111, 114, 118, 121, 124, 128, 131, 135, 138, 141, 145, 148,
  151, 155, 158, 162, 165, 168, 172, 175, 178, 182, 185, 189, 192, 195, 199,
  202, 206, 209, 212, 216, 219, 222, 226, 229, 233, 236, 239, 243, 246, 249,
  253, 256, 260, 263, 266, 270, 273, 276, 280, 283, 287, 290, 293, 297, 300,
  304, 307, 310, 314, 317, 320, 324, 327, 331, 334, 337, 341, 344, 347, 351,
  354, 358, 361, 364, 368, 371, 374, 378, 381, 385, 388, 391, 395, 398, 402,
  405, 408, 412, 415, 418, 422, 425, 429, 432, 435, 439, 442, 445, 449, 452,
  456, 459, 462, 466, 469, 472, 476, 479, 483, 486, 489, 493, 496,
] as const

export class ValantisRPool extends RPool {
  amountToken1LendingPool: bigint
  numStepsToken0FeeCurve: bigint
  MAX_SWAP_FEE_IN_BIPS = 10_000n
  minThresholdToken1: bigint
  maxThresholdToken1: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    amountToken1LendingPool: bigint,
    minThresholdToken1: bigint,
    maxThresholdToken1: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      reserve0,
      reserve1,
      routeGasEstimates.VALANTIS_BUY,
      routeGasEstimates.VALANTIS_SELL,
    )
    this.amountToken1LendingPool = amountToken1LendingPool
    this.minThresholdToken1 = minThresholdToken1
    this.maxThresholdToken1 = maxThresholdToken1
    this.numStepsToken0FeeCurve = BigInt(FEE_STEPS_BITWISE.length)
  }

  private convertToToken1 = (_amountToken0: bigint) => {
    return _amountToken0
  }

  public getSwapFeeInBips = (_amountIn: bigint, _tokenIn: string) => {
    if (getAddress(_tokenIn) !== getAddress(this.token0.address)) {
      return 0n
    }

    const expectedToken1Out = this.convertToToken1(_amountIn)
    const reserve1Total = this.reserve1 + this.amountToken1LendingPool
    const amount1AfterSwap =
      reserve1Total > expectedToken1Out ? reserve1Total - expectedToken1Out : 0n

    let feeInBips: bigint

    if (amount1AfterSwap > this.maxThresholdToken1) {
      feeInBips = BigInt(FEE_STEPS_BITWISE[0])
      return (
        (this.MAX_SWAP_FEE_IN_BIPS * feeInBips) /
        (this.MAX_SWAP_FEE_IN_BIPS - feeInBips)
      )
    }
    const tickNumberNumerator =
      (this.maxThresholdToken1 - amount1AfterSwap) * this.numStepsToken0FeeCurve

    const tickNumberDenominator =
      this.maxThresholdToken1 - this.minThresholdToken1

    const tickNumber = tickNumberNumerator / tickNumberDenominator

    if (tickNumber >= this.numStepsToken0FeeCurve) {
      feeInBips = BigInt(
        FEE_STEPS_BITWISE[Number(this.numStepsToken0FeeCurve - 1n)]!,
      )
    } else {
      feeInBips = BigInt(FEE_STEPS_BITWISE[Number(tickNumber)]!)
    }

    return (
      (this.MAX_SWAP_FEE_IN_BIPS * feeInBips) /
      (this.MAX_SWAP_FEE_IN_BIPS - feeInBips)
    )
  }

  public calculateAmountOutAfterFee = (
    amountIn: bigint,
    direction: boolean,
  ) => {
    const tokenIn = direction ? this.token0 : this.token1
    const feeInBips = this.getSwapFeeInBips(amountIn, tokenIn.address)
    return Number(
      (amountIn * this.MAX_SWAP_FEE_IN_BIPS) /
        (this.MAX_SWAP_FEE_IN_BIPS + feeInBips),
    )
  }

  protected totalAssets(): bigint {
    return this.reserve0
  }

  protected totalSupply(): bigint {
    return this.reserve0
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) {
      const amountMinusfee = this.calculateAmountOutAfterFee(
        BigInt(Math.floor(amountIn)),
        true,
      )
      return {
        out: amountMinusfee,
        gasSpent: this.swapGasCostSell,
      }
    } else {
      return {
        out: amountIn,
        gasSpent: this.swapGasCostBuy,
      }
    }
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      return {
        inp: amountOut,
        gasSpent: this.swapGasCostSell,
      }
    } else {
      const amountMinusfee = this.calculateAmountOutAfterFee(
        BigInt(Math.floor(amountOut)),
        true,
      )
      return {
        inp: amountMinusfee,
        gasSpent: this.swapGasCostBuy,
      }
    }
  }

  calcCurrentPriceWithoutFee(_direction: boolean): number {
    return 1
  }

  override uniqueID(): string {
    return `valantis-${this.address}`
  }
}
