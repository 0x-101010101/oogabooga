import { PoolType, TYPICAL_SWAP_GAS_COST } from '../../RPool'
import { BalV2RPool } from '../BalV2RPool'
import { ONE_36 } from '../FXMath'
import type { BalV2FXPoolCore } from './BalV2FXPoolCore'

export class BalV2FXRPool extends BalV2RPool<BalV2FXPoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
    skipFee = false,
  ): { out: number; gasSpent: number } {
    const [index0, index1] = direction
      ? [this.index0, this.index1]
      : [this.index1, this.index0]

    const amountInBI = BigInt(Math.floor(amountIn))

    const scalingPrerequisites = this.core.getTradeTokenMetadata(index0, index1)

    const amount36 = this.core.calculateTrade(
      amountInBI,
      index0,
      index1,
      false,
      direction,
    )

    if (amount36 === undefined) {
      return {
        out: 0,
        gasSpent: TYPICAL_SWAP_GAS_COST,
      }
    }
    const { epsilon36 } = this.core.getParsedFxPoolData(
      amountInBI,
      index0,
      index1,
      false,
      direction,
    )

    let output
    if (skipFee) {
      output = this.core.viewRawAmount(
        amount36[0] < 0 ? -amount36[0] : amount36[0],
        scalingPrerequisites.tokenOut.decimals,
        scalingPrerequisites.tokenOutLatestFxPrice,
        scalingPrerequisites.tokenOutfxOracleDecimals,
      )
    } else {
      const amountInWithFee36 = (amount36[0] * (ONE_36 - epsilon36)) / ONE_36
      output = this.core.viewRawAmount(
        amountInWithFee36 < 0 ? -amountInWithFee36 : amountInWithFee36,
        scalingPrerequisites.tokenOut.decimals,
        scalingPrerequisites.tokenOutLatestFxPrice,
        scalingPrerequisites.tokenOutfxOracleDecimals,
      )
    }

    return {
      out: Number(output),
      gasSpent: TYPICAL_SWAP_GAS_COST,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const [index0, index1] = direction
      ? [this.index0, this.index1]
      : [this.index1, this.index0]

    const amountOutBI = BigInt(Math.floor(amountOut))

    const { epsilon36 } = this.core.getParsedFxPoolData(
      amountOutBI,
      this.index0,
      this.index1,
      true,
      direction,
    )
    const { tokenIn, tokenInfxOracleDecimals, tokenInLatestFxPrice } =
      this.core.getTradeTokenMetadata(index0, index1)

    const amount36 = this.core.calculateTrade(
      amountOutBI,
      index0,
      index1,
      true,
      !direction,
    )

    if (amount36 === undefined) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: TYPICAL_SWAP_GAS_COST,
      }
    } else {
      const amountWithFee = (amount36[0] * (ONE_36 + epsilon36)) / ONE_36

      const input = this.core.viewRawAmount(
        amountWithFee < 0 ? -amountWithFee : amountWithFee,
        tokenIn.decimals,
        tokenInLatestFxPrice,
        tokenInfxOracleDecimals,
      )
      return {
        inp: Number(input),
        gasSpent: TYPICAL_SWAP_GAS_COST,
      }
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const amountIn = 1_000_000
    const { out } = this.calcOutByIn(amountIn, direction, true)

    return out / amountIn
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override setCurrentFlow(_flow0: number, _flow1: number) {
    // FX pools don't use flow variables
  }

  override poolType(): PoolType {
    return PoolType.FXPool
  }
}
