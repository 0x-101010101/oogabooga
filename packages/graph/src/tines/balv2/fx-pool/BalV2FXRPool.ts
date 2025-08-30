import invariant from 'tiny-invariant'
import { TYPICAL_SWAP_GAS_COST } from '../../RPool'
import { PoolType } from '../../types'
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

    const poolData = this.core.getParsedFxPoolData(
      amountInBI,
      index0,
      index1,
      true,
    )
    const epsilon36 = poolData.epsilon36
    const oldGlobalLiquidity36 = poolData.oldGlobalLiquidity36
    const newGlobalLiquidity36 = poolData.newGlobalLiquidity36
    const oldBalances36 = poolData.oldBalances36
    const newBalances36 = poolData.newBalances36
    const targetAmountInNumeraire36 = poolData.givenAmountInNumeraire36

    const amount36 = this.core.calculateTrade(
      oldGlobalLiquidity36,
      newGlobalLiquidity36,
      oldBalances36,
      newBalances36,
      targetAmountInNumeraire36,
      index0 === 1 ? 1 : 0,
      poolData,
    )

    if (amount36 === undefined) {
      return {
        out: 0,
        gasSpent: TYPICAL_SWAP_GAS_COST,
      }
    }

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

    const poolData = this.core.getParsedFxPoolData(
      amountOutBI,
      index0,
      index1,
      false,
    )
    const epsilon36 = poolData.epsilon36
    const oldGlobalLiquidity36 = poolData.oldGlobalLiquidity36
    const newGlobalLiquidity36 = poolData.newGlobalLiquidity36
    const oldBalances36 = poolData.oldBalances36
    const newBalances36 = poolData.newBalances36
    const targetAmountInNumeraire36 = -poolData.givenAmountInNumeraire36

    const { tokenIn, tokenInfxOracleDecimals, tokenInLatestFxPrice } =
      this.core.getTradeTokenMetadata(index0, index1)

    const amount36 = this.core.calculateTrade(
      oldGlobalLiquidity36,
      newGlobalLiquidity36,
      oldBalances36,
      newBalances36,
      targetAmountInNumeraire36,
      index0 === 1 ? 0 : 1,
      poolData,
    )

    if (amount36 === undefined) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: TYPICAL_SWAP_GAS_COST,
      }
    } else {
      // Fix: Ensure proper sign handling regardless of whether token is USDC or not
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
    const tokenIndex = direction ? this.index0 : this.index1
    invariant(this.core.tokens[tokenIndex])
    const amountIn = 10 ** this.core.tokens[tokenIndex].decimals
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
