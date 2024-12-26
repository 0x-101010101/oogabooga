import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { BalancerV2Error } from '../../../error/BalancerV2Error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType } from '../../RPool'
import { MathSol } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { BalV2RPool } from '../BalV2RPool'

// Fee 0.001 = swapFeePercentage / 1e18
export class BalV2ComposableStableRPool extends BalV2RPool<BalV2ComposableStablePoolCore> {
  public _getTokenBalanceGivenInvariantAndAllOtherBalances(
    balances: bigint[],
    invariant: bigint,
    tokenIndex: number,
  ): bigint {
    const ampTimesTotal =
      this.core.getAmplificationParameter() * BigInt(balances.length)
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
        this.core.poolId,
        `Pre ZERO_DIVISION validation: AmplificationParameter-${ampTimesTotal} P_D-${P_D}`,
      )
    }
    const c = MathSol.mul(
      MathSol.mul(
        MathSol.divUp(inv2, MathSol.mul(ampTimesTotal, P_D)),
        this.core.ampPrecision,
      ),
      balanceTokenIndex,
    )
    const b =
      sum +
      MathSol.mul(
        MathSol.divDown(invariant, ampTimesTotal),
        this.core.ampPrecision,
      )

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
    throw new BalancerV2Error(
      this.core.poolId,
      `STABLE_GET_BALANCE_DIDNT_CONVERGE`,
    )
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
    return this.core.tokens.map((t, idx) => {
      invariant(
        this.core.currentReserve(idx) !== undefined,
        'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
      )
      return this._scaleUp(this.core.currentReserve(idx), t.decimals)
    })
  }

  private _validateBalanceRatios(balances: bigint[]) {
    const amp = this.core.getAmplificationParameter()
    const maxRatio = Math.exp(
      (2 * Math.PI) / Math.sqrt(Number(amp) / Number(this.core.ampPrecision)),
    )

    for (let i = 0; i < balances.length; i++) {
      for (let j = i + 1; j < balances.length; j++) {
        if (balances[i] === 0n || balances[j] === 0n) continue

        const ratio = Number(balances[i]) / Number(balances[j])
        const inverseRatio = Number(balances[j]) / Number(balances[i])

        if (ratio > maxRatio || inverseRatio > maxRatio) {
          throw new BalancerV2Error(
            this.core.poolId,
            `BALANCE_RATIO_TOO_HIGH: ${Math.max(ratio, inverseRatio)} exceeds maximum ${maxRatio}. Balances: ${balances.map((b) => Number(b)).join(', ')}`,
          )
        }
      }
    }
  }

  private _validateSwapAmount(
    balances: bigint[],
    amount: bigint,
    inputIndex: number,
    outputIndex: number,
    isInByOut: boolean,
  ) {
    const amp = this.core.getAmplificationParameter()
    const maxSwapRatio =
      1 - 1 / Math.sqrt(1 + Number(amp) / Number(this.core.ampPrecision))

    const inputBalance = balances[inputIndex]
    const outputBalance = balances[outputIndex]

    invariant(
      inputBalance,
      `BalV2ComposableStableRPool._validateSwapAmount: invalid tokens inputIndex ${inputIndex}`,
    )
    invariant(
      outputBalance,
      `BalV2ComposableStableRPool._validateSwapAmount: invalid tokens outputIndex ${outputIndex}`,
    )

    if (isInByOut) {
      // For calcInByOut, check if output amount isn't too large relative to output balance
      const outputRatio = Number(amount) / Number(outputBalance)
      if (outputRatio > maxSwapRatio) {
        throw new BalancerV2Error(
          this.core.poolId,
          `OUTPUT_AMOUNT_TOO_HIGH: ${outputRatio} exceeds maximum ${maxSwapRatio}`,
        )
      }

      // Estimate input amount (rough approximation for validation)
      const estimatedInputAmount = (amount * inputBalance) / outputBalance
      const newInputBalance = inputBalance + estimatedInputAmount
      const ratio = Number(newInputBalance) / Number(outputBalance - amount)
      const maxRatio = Math.exp(
        (2 * Math.PI) / Math.sqrt(Number(amp) / Number(this.core.ampPrecision)),
      )

      if (ratio > maxRatio) {
        throw new BalancerV2Error(
          this.core.poolId,
          `RESULTING_BALANCE_RATIO_TOO_HIGH: ${ratio} would exceed maximum ${maxRatio}`,
        )
      }
    } else {
      // Original calcOutByIn validation
      const inputRatio = Number(amount) / Number(inputBalance)
      if (inputRatio > maxSwapRatio) {
        throw new BalancerV2Error(
          this.core.poolId,
          `SWAP_AMOUNT_TOO_HIGH: ${inputRatio} exceeds maximum ${maxSwapRatio}`,
        )
      }

      const newInputBalance = inputBalance + amount
      const ratio = Number(newInputBalance) / Number(outputBalance)
      const maxRatio = Math.exp(
        (2 * Math.PI) / Math.sqrt(Number(amp) / Number(this.core.ampPrecision)),
      )

      if (ratio > maxRatio) {
        throw new BalancerV2Error(
          this.core.poolId,
          `RESULTING_BALANCE_RATIO_TOO_HIGH: ${ratio} would exceed maximum ${maxRatio}`,
        )
      }
    }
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

    this._validateBalanceRatios(balances)

    invariant(
      this.core.tokens[inputIndex],
      'BalV2ComposableStableRPool.calcOutByIn: invalid tokens inputIndex',
    )
    invariant(
      this.core.tokens[outputIndex],
      'BalV2ComposableStableRPool.calcOutByIn: invalid tokens outputIndex',
    )

    let tokenAmountIn = this._scaleUp(
      BigInt(Math.round(amountIn)),
      this.core.tokens[inputIndex].decimals,
    )

    this._validateSwapAmount(
      balances,
      tokenAmountIn,
      inputIndex,
      outputIndex,
      false,
    )

    tokenAmountIn =
      tokenAmountIn - MathSol.mulUpFixed(tokenAmountIn, BigInt(this.core.fee))

    const inv = this.core.calculateInvariant(balances)

    balances[inputIndex] = balances[inputIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outputIndex,
      )
    let out = balances[outputIndex] - finalBalanceOut - BigInt(1)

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

    this._validateBalanceRatios(balances)

    invariant(
      this.core.tokens[inputIndex] !== undefined,
      'BalV2ComposableStableRPool.calcOutByIn: invalid token inputIndex',
    )
    invariant(
      this.core.tokens[outputIndex] !== undefined,
      'BalV2ComposableStableRPool.calcOutByIn: invalid token outputIndex',
    )

    let tokenAmountOut = BigInt(Math.round(amountOut))

    tokenAmountOut = this._scaleUp(
      tokenAmountOut,
      this.core.tokens[outputIndex].decimals,
    )

    this._validateSwapAmount(
      balances,
      tokenAmountOut,
      inputIndex,
      outputIndex,
      true,
    )

    const inv = this.core.calculateInvariant(balances)

    balances[outputIndex] = MathSol.sub(balances[outputIndex], tokenAmountOut)

    const finalBalanceIn =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        inputIndex,
      )

    let amountIn = MathSol.add(
      MathSol.sub(finalBalanceIn, balances[inputIndex]),
      BigInt(1),
    )
    amountIn = MathSol.divUpFixed(
      amountIn,
      MathSol.complementFixed(this.core.fee),
    )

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
    if (inv === 0n) return 0

    const smallAmount = 1_000_000n // Using 1 unit (scaled to 1e6) for approximation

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
    const out = balances[outputIndex]! - finalBalanceOut - BigInt(1)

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
    ampPrecision: bigint
    startAmplificationValue: bigint
    endAmplificationValue: bigint
    startAmplificationChangeTime: bigint
    endAmplificationChangeTime: bigint
  }
export class BalV2ComposableStablePoolCore extends BalV2PoolCore {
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
  }: BalV2ComposableStablePoolCoreConstructorParams) {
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
