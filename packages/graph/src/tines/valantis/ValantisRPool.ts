import { type Address, getAddress } from 'viem'
import { routeGasEstimates } from '../../router'
import { RPool, type RToken } from '../RPool'
import { ValantisError } from './error'

export class ValantisRPool extends RPool {
  amountToken1LendingPool: bigint
  numStepsToken0FeeCurve: bigint
  MAX_SWAP_FEE_IN_BIPS = 10_000n
  minThresholdToken1: bigint
  maxThresholdToken1: bigint
  feeStepsBitwise: bigint[]

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    amountToken1LendingPool: bigint,
    minThresholdToken1: bigint,
    maxThresholdToken1: bigint,
    feeStepsBitwise: readonly number[],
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
    this.numStepsToken0FeeCurve = BigInt(feeStepsBitwise.length)
    this.feeStepsBitwise = feeStepsBitwise.map((f) => BigInt(f))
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
      if (!this.feeStepsBitwise[0]) {
        throw new ValantisError(
          'Valantis.getSwapFeeInBips error: feeSteps index out of bounds',
          this.uniqueID(),
        )
      }
      feeInBips = BigInt(this.feeStepsBitwise[0])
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
        this.feeStepsBitwise[Number(this.numStepsToken0FeeCurve - 1n)]!,
      )
    } else {
      feeInBips = BigInt(this.feeStepsBitwise[Number(tickNumber)]!)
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
