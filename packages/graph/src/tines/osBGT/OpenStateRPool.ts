import { type Address, getAddress } from 'viem'
import { routeGasEstimates } from '../../router'
import { ERC4626RPool } from '../ERC4626RPool'
import type { RToken } from '../RPool'

export class OpenStateRPool extends ERC4626RPool {
  public readonly MAX_FEE = 15_000
  public readonly FEE_PRECISION = 1_000_000

  public entryFee: number
  public exitFee: number
  public isExtractorFeeExempt: boolean

  constructor(
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    psm: Address,
    reserve0: bigint,
    reserve1: bigint,
    entryFee: number,
    exitFee: number,
    isExtractorFeeExempt: boolean,
  ) {
    super(
      // address of the vault
      getAddress(psm),
      token0,
      token1,
      reserve0,
      reserve1,
      // Taken from
      routeGasEstimates.OPENSTATE_BUY,
      routeGasEstimates.OPENSTATE_SELL,
    )
    this.isExtractorFeeExempt = isExtractorFeeExempt
    this.entryFee = entryFee
    this.exitFee = exitFee
  }

  protected convertToAssetsWithOffset(shares: bigint, assets: bigint): bigint {
    return (
      (shares * (this.totalAssets() + assets)) / (this.totalSupply() + shares)
    )
  }

  protected deductFee(amount: number, fee: number): number {
    if (fee === 0) return amount
    const feeAmount = (amount * fee) / this.FEE_PRECISION
    return amount - feeAmount
  }

  protected addFeeBack(netAmount: number, fee: number): number {
    if (fee === 0) return netAmount
    return (netAmount * this.FEE_PRECISION) / (this.FEE_PRECISION - fee)
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) {
      const shares = super.calcOutByIn(amountIn, direction)
      return {
        out: this.deductFee(
          Number(
            this.convertToAssetsWithOffset(
              BigInt(shares.out),
              BigInt(Math.round(amountIn)),
            ),
          ),
          this.isExtractorFeeExempt ? 0 : this.entryFee,
        ),
        gasSpent: shares.gasSpent,
      }
    } else {
      return {
        out: this.deductFee(
          Number(amountIn),
          this.isExtractorFeeExempt ? 0 : this.exitFee,
        ),
        gasSpent: this.swapGasCostSell,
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
      const shares = this.convertToShares(
        BigInt(
          Math.round(
            this.addFeeBack(
              amountOut,
              this.isExtractorFeeExempt ? 0 : this.entryFee,
            ),
          ),
        ),
      )
      const assets = super.calcInByOut(Number(shares), true)
      return {
        inp: assets.inp,
        gasSpent: assets.gasSpent,
      }
    } else {
      return {
        inp: this.addFeeBack(
          amountOut,
          this.isExtractorFeeExempt ? 0 : this.exitFee,
        ),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  // returns 1 after converting to assets (ibgt:osbgt => 1:1)
  override calcCurrentPriceWithoutFee(direction: boolean): number {
    return Number(
      super.convertToAssets(
        BigInt(Math.round(super.calcCurrentPriceWithoutFee(direction))),
      ),
    )
  }

  override uniqueID(): string {
    return `osbgt-${this.address}`
  }
}
