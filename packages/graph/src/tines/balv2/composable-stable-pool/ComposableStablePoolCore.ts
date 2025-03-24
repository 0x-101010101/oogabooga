import invariant from 'tiny-invariant'
import { BalancerV2Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { MathSol } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { ComposableStableRPool } from './ComposableStableRPool'

export type ComposableStablePoolCoreConstructorParams =
  BalV2PoolConstructorParams & {
    ampPrecision: bigint
    startAmplificationValue: bigint
    endAmplificationValue: bigint
    startAmplificationChangeTime: bigint
    endAmplificationChangeTime: bigint
  }

export class ComposableStablePoolCore extends BalV2PoolCore {
  ampPrecision: bigint
  startAmplificationValue = 0n
  endAmplificationValue = 0n
  startAmplificationChangeTime = 0n
  endAmplificationChangeTime = 0n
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
  }: ComposableStablePoolCoreConstructorParams) {
    super({ vault, tokens, poolId, fee, reserves })
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
  }

  public calculateInvariant(balances: bigint[]): bigint {
    let sum = 0n
    const numTokens = BigInt(this.tokens.length)

    for (const balance of balances) {
      sum = MathSol.add(sum, balance)
    }

    if (sum === 0n) {
      return 0n
    }

    let prevInvariant = BigInt(0)
    let invariant = sum
    const ampTimesTotal = MathSol.mul(
      this.getAmplificationParameter(),
      numTokens,
    )

    for (let i = 0; i < 255; ++i) {
      let P_D = invariant
      for (let j = 0; j < balances.length; ++j) {
        const balanceJ = balances[j] || 0n
        P_D = MathSol.divDown(
          MathSol.mul(P_D, invariant),
          MathSol.mul(balanceJ, BigInt(numTokens)),
        )
      }
      prevInvariant = invariant
      invariant = MathSol.divDown(
        MathSol.mul(
          // (ampTimesTotal * sum) / AMP_PRECISION + D_P * numTokens
          MathSol.divDown(MathSol.mul(ampTimesTotal, sum), this.ampPrecision) +
            MathSol.mul(P_D, BigInt(numTokens)),
          invariant,
        ),
        // ((ampTimesTotal - _AMP_PRECISION) * invariant) / _AMP_PRECISION + (numTokens + 1) * D_P
        MathSol.divDown(
          MathSol.mul(ampTimesTotal - this.ampPrecision, invariant),
          this.ampPrecision,
        ) + MathSol.mul(numTokens + 1n, P_D),
      )

      if (invariant > prevInvariant) {
        if (invariant - prevInvariant <= 1) {
          return invariant
        }
      } else if (prevInvariant - invariant <= 1) {
        return invariant
      }
    }
    throw new BalancerV2Error(this.poolId, `STABLE_GET_BALANCE_DIDNT_CONVERGE`)
  }

  public getAmplificationParameter(): bigint {
    const currentTimestamp = BigInt(Math.floor(Date.now() / 1000))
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

    return this.endAmplificationValue
  }

  public setAmplificationParameterChange(
    startValue: bigint,
    endValue: bigint,
    startTime: bigint,
    endTime: bigint,
  ) {
    this.startAmplificationValue = startValue
    this.endAmplificationValue = endValue
    this.startAmplificationChangeTime = startTime
    this.endAmplificationChangeTime = endTime
  }

  public handleAmplificationValueStopped(currentValue: bigint) {
    this.endAmplificationValue = currentValue
  }

  public calcOutByIn(amountInDiff: number, inpIndex: number, outIndex: number) {
    const balances = this._getScaledBalances()

    if (!balances[inpIndex] || !balances[outIndex]) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolId}_${inpIndex}_${outIndex}`,
        `ComposableStablePoolCore.calcOutByIn: empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    invariant(
      this.tokens[inpIndex],
      `ComposableStablePoolCore.calcOutByIn tokens[${inpIndex}]`,
    )
    invariant(
      this.tokens[outIndex],
      `ComposableStablePoolCore.calcOutByIn tokens[${outIndex}]`,
    )
    invariant(
      this.currentFlow[inpIndex] !== undefined,
      `ComposableStablePoolCore.calcOutByIn currentFlow[${inpIndex}]`,
    )
    invariant(
      this.currentFlow[outIndex] !== undefined,
      `ComposableStablePoolCore.calcOutByIn currentFlow[${outIndex}]`,
    )

    let tokenAmountIn = this._scaleUp(
      BigInt(Math.round(amountInDiff)),
      this.tokens[inpIndex].decimals,
    )

    tokenAmountIn =
      tokenAmountIn - MathSol.mulUpFixed(tokenAmountIn, BigInt(this.fee))

    const inv = this.calculateInvariant(balances)

    balances[inpIndex] = balances[inpIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outIndex,
      )
    let out = balances[outIndex] - finalBalanceOut - BigInt(1)

    out = this._scaleDown(out, this.tokens[outIndex].decimals)

    return Number(out)
  }

  public calcInByOut(
    amountOutDiff: number,
    inpIndex: number,
    outIndex: number,
  ) {
    const balances = this._getScaledBalances()

    if (!balances[outIndex] || !balances[inpIndex]) {
      return Number.POSITIVE_INFINITY
    }

    invariant(
      this.tokens[inpIndex] !== undefined,
      `ComposableStablePoolCore.calcInByOut tokens[${inpIndex}]`,
    )
    invariant(
      this.tokens[outIndex] !== undefined,
      `ComposableStablePoolCore.calcInByOut tokens[${outIndex}]`,
    )
    invariant(
      this.currentFlow[outIndex] !== undefined,
      `ComposableStablePoolCore.calcInByOut currentFlow[${outIndex}]`,
    )
    invariant(
      this.currentFlow[inpIndex] !== undefined,
      `ComposableStablePoolCore.calcInByOut currentFlow[${inpIndex}]`,
    )
    let tokenAmountOut = BigInt(Math.round(amountOutDiff))
    tokenAmountOut = this._scaleUp(
      tokenAmountOut,
      this.tokens[outIndex].decimals,
    )

    const inv = this.calculateInvariant(balances)

    balances[outIndex] = MathSol.sub(balances[outIndex], tokenAmountOut)

    const finalBalanceIn =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        inpIndex,
      )

    if (finalBalanceIn < balances[inpIndex]) {
      return Number.POSITIVE_INFINITY
    }
    let amountIn = MathSol.add(
      MathSol.sub(finalBalanceIn, balances[inpIndex]),
      BigInt(1),
    )
    amountIn = MathSol.divUpFixed(amountIn, MathSol.complementFixed(this.fee))

    amountIn = this._scaleDown(amountIn, this.tokens[inpIndex].decimals)
    return Number(amountIn)
  }

  private _scaleDown(tokenAmount: bigint, tokenDecimals: number): bigint {
    const scaleFactor = 18 - tokenDecimals // Fixed order

    if (scaleFactor > 0) {
      // Changed condition
      return MathSol.divDown(tokenAmount, 10n ** BigInt(scaleFactor)) // Changed to divDown
    }

    return tokenAmount
  }

  private _scaleUp(tokenAmount: bigint, tokenDecimals: number): bigint {
    const scaleFactor = 18 - tokenDecimals
    if (scaleFactor > 0) {
      return MathSol.mul(tokenAmount, 10n ** BigInt(scaleFactor))
    }

    return tokenAmount
  }

  private _getScaledBalances(): bigint[] {
    return this.tokens.map((t, idx) => {
      invariant(
        this.reserves[idx] !== undefined,
        'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
      )
      invariant(
        this.currentFlow[idx] !== undefined,
        'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
      )
      return this._scaleUp(
        this.reserves[idx] + BigInt(this.currentFlow[idx]),
        t.decimals,
      )
    })
  }

  calcCurrentPriceWithoutFee(inputIndex: number, outputIndex: number): number {
    const balances = this._getScaledBalances()

    if (!balances[inputIndex] || !balances[outputIndex]) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolId}_${inputIndex}_${outputIndex}`,
        `ComposableStablePoolCore.calcCurrentPriceWithoutFee: empty reserve input ${inputIndex} output ${outputIndex}`,
      )
    }

    invariant(
      this.tokens[inputIndex],
      'BalV2ComposableStableRPool.calcCurrentPriceWithoutFee: invalid tokens inputIndex',
    )
    invariant(
      this.tokens[outputIndex],
      'BalV2ComposableStableRPool.calcCurrentPriceWithoutFee: invalid tokens outputIndex',
    )

    const inv = this.calculateInvariant(balances)
    if (inv === 0n) return 0

    const smallAmount = BigInt(10 ** this.tokens[inputIndex].decimals) // Using 1 unit (scaled to 1e6) for approximation

    const tokenAmountIn = this._scaleUp(
      smallAmount,
      this.tokens[inputIndex].decimals,
    )
    balances[inputIndex] = balances[inputIndex]! + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outputIndex,
      )
    const out = balances[outputIndex]! - finalBalanceOut - BigInt(1)

    return (
      (Number(out) / Number(tokenAmountIn)) *
      10 **
        (this.tokens[outputIndex].decimals - this.tokens[inputIndex].decimals)
    )
  }

  public _getTokenBalanceGivenInvariantAndAllOtherBalances(
    balances: bigint[],
    invariant: bigint,
    tokenIndex: number,
  ): bigint {
    const ampTimesTotal =
      this.getAmplificationParameter() * BigInt(balances.length)
    let sum = balances[0] || 0n
    let P_D = sum * BigInt(balances.length)
    for (let j = 1; j < balances.length; j++) {
      const balanceJ = balances[j] || 0n
      P_D = MathSol.divDown(
        MathSol.mul(MathSol.mul(P_D, balanceJ), BigInt(balances.length)),
        invariant,
      )
      sum = sum + balanceJ
    }
    const balanceTokenIndex = balances[tokenIndex] || 0n
    // No need to use safe math, based on the loop above `sum` is greater than or equal to `balances[tokenIndex]`
    sum = sum - balanceTokenIndex

    const inv2 = MathSol.mul(invariant, invariant)
    // We remove the balance fromm c by multiplying it
    if (!ampTimesTotal || !P_D) {
      throw new BalancerV2Error(
        this.poolId,
        `Pre ZERO_DIVISION validation: AmplificationParameter-${ampTimesTotal} P_D-${P_D}`,
      )
    }
    const c = MathSol.mul(
      MathSol.mul(
        MathSol.divUp(inv2, MathSol.mul(ampTimesTotal, P_D)),
        this.ampPrecision,
      ),
      balanceTokenIndex,
    )
    const b =
      sum +
      MathSol.mul(MathSol.divDown(invariant, ampTimesTotal), this.ampPrecision)

    // We iterate to find the balance
    let prevTokenBalance = 0n
    // We multiply the first iteration outside the loop with the invariant to set the value of the
    // initial approximation.
    let tokenBalance = MathSol.divUp(inv2 + c, invariant + b)

    for (let i = 0; i < 255; i++) {
      prevTokenBalance = tokenBalance

      tokenBalance = MathSol.divUp(
        MathSol.mul(tokenBalance, tokenBalance) + c,
        MathSol.mul(tokenBalance, BigInt(2)) + b - invariant,
      )

      if (tokenBalance > prevTokenBalance) {
        if (tokenBalance - prevTokenBalance <= 1) {
          return tokenBalance
        }
      } else if (prevTokenBalance - tokenBalance <= 1) {
        return tokenBalance
      }
    }
    throw new BalancerV2Error(this.poolId, `STABLE_GET_BALANCE_DIDNT_CONVERGE`)
  }

  public override updateCore({
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    ...baseParams
  }: ComposableStablePoolCoreConstructorParams) {
    super.updateCore(baseParams)
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
  }

  createRPool(): ComposableStableRPool[] {
    const pools: ComposableStableRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i)
      for (let j = i + 1; j < this.tokens.length; ++j)
        pools.push(
          new ComposableStableRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V2_STABLE_BUY,
            routeGasEstimates.BALANCER_V2_STABLE_SELL,
          ),
        )
    return pools
  }
}
