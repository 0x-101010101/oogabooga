import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { BalancerV2Error } from '../../../error/BalancerV2Error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType } from '../../RPool'
import { ONE_NUM } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { BalV2RPool } from '../BalV2RPool'

// Fee 0.001 = swapFeePercentage / 1e18
export class BalV2ComposableStableRPool extends BalV2RPool<BalV2ComposableStablePoolCore> {
  public _getTokenBalanceGivenInvariantAndAllOtherBalances(
    balances: number[],
    invariant: number,
    tokenIndex: number,
  ): number {
    const ampTimesTotal =
      this.core.getAmplificationParameter() * balances.length
    let sum = balances[0] || 0
    let P_D = sum * balances.length

    for (let j = 1; j < balances.length; j++) {
      const balanceJ = balances[j] || 0
      P_D = Math.floor((P_D * balanceJ * balances.length) / invariant)

      sum = sum + balanceJ
    }

    const balanceTokenIndex = balances[tokenIndex] || 0
    // No need to use safe math, based on the loop above `sum` is greater than or equal to `balances[tokenIndex]`
    sum = sum - balanceTokenIndex

    const inv2 = invariant ** 2

    if (!ampTimesTotal || !P_D) {
      throw new BalancerV2Error(
        this.core.poolId,
        `Pre ZERO_DIVISION validation: AmplificationParameter-${ampTimesTotal} P_D-${P_D}`,
      )
    }

    const partialC1 = Math.ceil(inv2 / P_D)
    // Then divide by ampTimesTotal
    const partialC2 = Math.ceil(partialC1 / ampTimesTotal)
    // Finally multiply by amp precision and balance
    const c = partialC2 * Number(this.core.ampPrecision) * balanceTokenIndex

    // For b calculation, divide first then multiply
    const partialB = Math.floor(invariant / ampTimesTotal)
    const b = sum + Number(this.core.ampPrecision) * partialB

    // Initial token balance calculation
    let tokenBalance = Math.ceil((inv2 + c) / (invariant + b))

    let prevTokenBalance = 0
    for (let i = 0; i < 255; i++) {
      prevTokenBalance = tokenBalance

      // Original formula restructured to avoid large numbers:
      // (tokenBalance^2 + c) / (tokenBalance * 2 + b - invariant)
      const numerator = tokenBalance * tokenBalance + c
      const denominator = tokenBalance * 2 + b - invariant
      tokenBalance = Math.ceil(numerator / denominator)
      if (tokenBalance > prevTokenBalance) {
        if (tokenBalance - prevTokenBalance <= 10 ** 15) {
          return tokenBalance
        }
      } else if (prevTokenBalance - tokenBalance <= 10 ** 15) {
        return tokenBalance
      }
    }
    throw new BalancerV2Error(
      this.core.poolId,
      `STABLE_GET_BALANCE_DIDNT_CONVERGE`,
    )
  }

  private _scaleDown(tokenAmount: number, tokenDecimals: number): number {
    const scaleFactor = 18 - tokenDecimals // Fixed order

    if (scaleFactor > 0) {
      // Changed condition
      return Math.ceil(tokenAmount / 10 ** scaleFactor)
    }

    return tokenAmount
  }

  private _scaleUp(tokenAmount: number, tokenDecimals: number): number {
    const scaleFactor = 18 - tokenDecimals
    if (scaleFactor > 0) {
      return tokenAmount * 10 ** scaleFactor
    }

    return tokenAmount
  }

  private _getScaledBalances(): number[] {
    return this.core.tokens.map((t, idx) => {
      invariant(
        this.core.currentReserve(idx) !== undefined,
        'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
      )
      return this._scaleUp(Number(this.core.currentReserve(idx)), t.decimals)
    })
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!amountIn) {
      return { out: 0, gasSpent: this.swapGasCost }
    }

    const inputIndex = direction ? this.index0 : this.index1
    const outputIndex = direction ? this.index1 : this.index0

    const balances = this._getScaledBalances()
    if (!balances[inputIndex] || !balances[outputIndex]) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `BalancerV2(ComposableStable): empty reserve input ${inputIndex} output ${outputIndex}`,
      )
    }

    invariant(
      this.core.tokens[inputIndex],
      'BalV2ComposableStableRPool.calcOutByIn: invalid tokens inputIndex',
    )
    invariant(
      this.core.tokens[outputIndex],
      'BalV2ComposableStableRPool.calcOutByIn: invalid tokens outputIndex',
    )

    let tokenAmountIn = this._scaleUp(
      Math.round(amountIn),
      this.core.tokens[inputIndex].decimals,
    )
    tokenAmountIn =
      tokenAmountIn - Math.floor((tokenAmountIn / ONE_NUM) * this.core.fee)

    const inv = this.core.calculateInvariant(balances)
    balances[inputIndex] = balances[inputIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outputIndex,
      )
    let out = balances[outputIndex] - finalBalanceOut - 1
    out = this._scaleDown(out, this.core.tokens[outputIndex].decimals)
    return { out: Number(out), gasSpent: this.swapGasCost }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const inputIndex = direction ? this.index0 : this.index1
    const outputIndex = direction ? this.index1 : this.index0
    const balances = this._getScaledBalances()

    if (!balances[outputIndex] || !balances[inputIndex]) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: this.swapGasCost,
      }
    }

    invariant(
      this.core.tokens[inputIndex] !== undefined,
      'BalV2ComposableStableRPool.calcOutByIn: invalid token inputIndex',
    )
    invariant(
      this.core.tokens[outputIndex] !== undefined,
      'BalV2ComposableStableRPool.calcOutByIn: invalid token outputIndex',
    )

    let tokenAmountOut = Math.round(amountOut)

    tokenAmountOut = this._scaleUp(
      tokenAmountOut,
      this.core.tokens[outputIndex].decimals,
    )

    const inv = this.core.calculateInvariant(balances)

    balances[outputIndex] -= tokenAmountOut

    const finalBalanceIn =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        inputIndex,
      )

    let amountIn = finalBalanceIn - balances[inputIndex] + 1

    amountIn = Math.ceil((amountIn / (ONE_NUM - this.core.fee)) * ONE_NUM)

    amountIn = this._scaleDown(amountIn, this.core.tokens[inputIndex].decimals)
    return {
      inp: Number.parseInt(amountIn.toString()),
      gasSpent: this.swapGasCost,
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const inputIndex = direction ? this.index0 : this.index1
    const outputIndex = direction ? this.index1 : this.index0

    const balances = this._getScaledBalances()
    if (!balances[inputIndex] || !balances[outputIndex]) {
      logger.warning(
        `BalancerV2(ComposableStable): Empty reserves input ${inputIndex} output ${outputIndex}`,
      )
    }

    invariant(
      this.core.tokens[inputIndex],
      'BalV2ComposableStableRPool.calcCurrentPriceWithoutFee: invalid tokens inputIndex',
    )
    invariant(
      this.core.tokens[outputIndex],
      'BalV2ComposableStableRPool.calcCurrentPriceWithoutFee: invalid tokens outputIndex',
    )

    const inv = this.core.calculateInvariant(balances)
    if (inv === 0) return 0

    const smallAmount = 10 ** this.core.tokens[inputIndex].decimals // Using 1 unit (scaled to 1e6) for approximation

    const tokenAmountIn = this._scaleUp(
      smallAmount,
      this.core.tokens[inputIndex].decimals,
    )

    balances[inputIndex] = balances[inputIndex]! + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outputIndex,
      )

    const out = balances[outputIndex]! - finalBalanceOut - 1

    return (
      (Number(out) / Number(tokenAmountIn)) *
      10 **
        (this.core.tokens[outputIndex].decimals -
          this.core.tokens[inputIndex].decimals)
    )
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override poolType(): PoolType {
    return PoolType.ComposableStablePool
  }
}

export type BalV2ComposableStablePoolCoreConstructorParams =
  BalV2PoolConstructorParams & {
    ampPrecision: number
    startAmplificationValue: number
    endAmplificationValue: number
    startAmplificationChangeTime: number
    endAmplificationChangeTime: number
  }
export class BalV2ComposableStablePoolCore extends BalV2PoolCore {
  ampPrecision: number
  startAmplificationValue = 0
  endAmplificationValue = 0
  startAmplificationChangeTime = 0
  endAmplificationChangeTime = 0
  constructor({
    vault,
    tokens,
    fee, // human readable
    poolId,
    reserves,
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
  }: BalV2ComposableStablePoolCoreConstructorParams) {
    super({ vault, tokens, poolId, fee, reserves })
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
  }

  public calculateInvariant(balances: number[]): number {
    let sum = 0
    const numTokens = this.tokens.length

    for (const balance of balances) {
      sum += balance
    }

    if (sum === 0) {
      return 0
    }

    let prevInvariant = 0
    let invariant = sum

    const ampTimesTotal = this.getAmplificationParameter() * numTokens

    for (let i = 0; i < 255; ++i) {
      let P_D = invariant
      for (let j = 0; j < balances.length; ++j) {
        const balanceJ = balances[j] || 0
        P_D = Math.floor((P_D * invariant) / (balanceJ * numTokens))
      }

      prevInvariant = invariant
      invariant = Math.floor(
        Math.floor(
          (Math.floor((ampTimesTotal * sum) / Number(this.ampPrecision)) +
            P_D * numTokens) *
            invariant,
        ) /
          (Math.floor(
            ((ampTimesTotal - Number(this.ampPrecision)) * invariant) /
              Number(this.ampPrecision),
          ) +
            (numTokens + 1) * P_D),
      )

      if (invariant > prevInvariant) {
        if (invariant - prevInvariant <= 10 ** 15) {
          return invariant
        }
      } else if (prevInvariant - invariant <= 10 ** 15) {
        return invariant
      }
    }
    throw new BalancerV2Error(this.poolId, `STABLE_GET_BALANCE_DIDNT_CONVERGE`)
  }

  public getAmplificationParameter(): number {
    const currentTimestamp = Math.floor(Date.now() / 1000)
    if (currentTimestamp < this.endAmplificationChangeTime) {
      if (this.endAmplificationValue > this.startAmplificationValue) {
        return (
          this.startAmplificationValue +
          ((this.endAmplificationValue - this.startAmplificationValue) *
            (currentTimestamp - this.startAmplificationChangeTime)) /
            (this.endAmplificationChangeTime -
              this.startAmplificationChangeTime)
        )
      } else {
        return (
          this.startAmplificationValue -
          ((this.startAmplificationValue - this.endAmplificationValue) *
            (currentTimestamp - this.startAmplificationChangeTime)) /
            (this.endAmplificationChangeTime -
              this.startAmplificationChangeTime)
        )
      }
    }

    return Number(this.endAmplificationValue)
  }

  public setAmplificationParameterChange(
    startValue: number,
    endValue: number,
    startTime: number,
    endTime: number,
  ) {
    this.startAmplificationValue = startValue
    this.endAmplificationValue = endValue
    this.startAmplificationChangeTime = startTime
    this.endAmplificationChangeTime = endTime
  }

  public handleAmplificationValueStopped(currentValue: number) {
    this.endAmplificationValue = currentValue
  }

  public override updateCore({
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    ...baseParams
  }: BalV2ComposableStablePoolCoreConstructorParams) {
    super.updateCore(baseParams)
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
  }

  createRPool(): BalV2ComposableStableRPool[] {
    const pools: BalV2ComposableStableRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i)
      for (let j = i + 1; j < this.tokens.length; ++j)
        pools.push(new BalV2ComposableStableRPool(this, i, j))
    return pools
  }
}
