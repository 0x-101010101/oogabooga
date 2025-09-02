import { isSameAddress } from '@oogabooga/core'
import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { BalancerV2Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { MathSol } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { ComposableStableRPool } from './ComposableStableRPool'

const MAX_ITERATIONS = 255
const CALC_BALANCE_SEARCH_RANGE = 10n
const CALC_INVARIANT_SEARCH_RANGE = 1n

export type ComposableStablePoolCoreConstructorParams =
  BalV2PoolConstructorParams & {
    ampPrecision: bigint
    startAmplificationValue: bigint
    endAmplificationValue: bigint
    startAmplificationChangeTime: bigint
    endAmplificationChangeTime: bigint
    tokenRatesCache: bigint[] // does not contain bpt rate cache
    invariant?: bigint
  }

export class ComposableStablePoolCore extends BalV2PoolCore {
  ampPrecision: bigint
  startAmplificationValue = 0n
  endAmplificationValue = 0n
  startAmplificationChangeTime = 0n
  endAmplificationChangeTime = 0n
  tokenRatesCache: bigint[] = []

  public invariantCache: bigint | null = null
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
    tokenRatesCache,
    invariant,
  }: ComposableStablePoolCoreConstructorParams) {
    super({ vault, tokens, poolId, fee, reserves })
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
    this.tokenRatesCache = tokenRatesCache
    if (invariant) {
      this.invariantCache = invariant
    } else {
      const balances = this._getScaledBalances()
      this.invariantCache = this.calculateInvariant(balances)
    }
  }

  public calculateInvariant(balances: bigint[]): bigint | null {
    let sum = 0n
    const numTokens = BigInt(this.tokens.length - 1)

    for (const balance of balances) {
      sum += balance
    }

    if (sum === 0n) {
      return 0n
    }

    let prevInvariant = 0n
    let invariant = sum
    const ampTimesTotal = this.getAmplificationParameter() * numTokens

    for (let i = 0; i < MAX_ITERATIONS; ++i) {
      let P_D = invariant
      for (let j = 0; j < balances.length; ++j) {
        const balanceJ = balances[j] || 0n
        P_D = MathSol.divDown(P_D * invariant, balanceJ * numTokens)
      }
      prevInvariant = invariant
      invariant = MathSol.divDown(
        // (ampTimesTotal * sum) / AMP_PRECISION + D_P * numTokens
        (MathSol.divDown(ampTimesTotal * sum, this.ampPrecision) +
          P_D * numTokens) *
          invariant,
        // ((ampTimesTotal - _AMP_PRECISION) * invariant) / _AMP_PRECISION + (numTokens + 1) * D_P
        MathSol.divDown(
          (ampTimesTotal - this.ampPrecision) * invariant,
          this.ampPrecision,
        ) +
          (numTokens + 1n) * P_D,
      )

      const diff =
        invariant > prevInvariant
          ? invariant - prevInvariant
          : prevInvariant - invariant

      if (diff <= CALC_INVARIANT_SEARCH_RANGE) {
        return invariant
      }
    }

    return null
  }

  public precalculateInvariant(): void {
    const balances = this._getScaledBalances()
    this.invariantCache = this.calculateInvariant(balances)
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
    this.precalculateInvariant()
  }

  public handleTokenRateCacheChanged(tokenIndex: number, rate: bigint) {
    this.tokenRatesCache[tokenIndex] = rate
    this.precalculateInvariant()
  }

  public handleAmplificationValueStopped(currentValue: bigint) {
    this.endAmplificationValue = currentValue
    this.precalculateInvariant()
  }

  public calcOutByIn(amountInDiff: number, inpIndex: number, outIndex: number) {
    const balances = this._getScaledBalances()
    const bptIndex = this.getBptIdx()

    invariant(
      bptIndex !== null,
      `ComposableStablePoolCore.calcOutByIn: bptIndex not found`,
    )

    const balancesInpIndex = bptIndex < inpIndex ? inpIndex - 1 : inpIndex
    const balancesOutIndex = bptIndex < outIndex ? outIndex - 1 : outIndex

    if (!balances[balancesInpIndex] || !balances[balancesOutIndex]) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolId}_${inpIndex}_${outIndex}`,
        `ComposableStablePoolCore.calcOutByIn: empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    let tokenAmountIn = BigInt(Math.round(amountInDiff))

    tokenAmountIn =
      tokenAmountIn - MathSol.mulUpFixed(tokenAmountIn, BigInt(this.fee))

    tokenAmountIn = this._scaleUp(inpIndex, tokenAmountIn)

    const inv = this.getInvariant(balances)

    if (!inv) {
      throw new BalancerV2Error(
        this.poolId,
        'ComposableStablePoolCore.calcOutByIn: invariantCache is null',
      )
    }

    balances[balancesInpIndex] = balances[balancesInpIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        balancesOutIndex,
      )
    let out = balances[balancesOutIndex] - finalBalanceOut - 1n

    out = this._scaleDown(outIndex, out)

    return Number(out)
  }

  public calcInByOut(
    amountOutDiff: number,
    inpIndex: number,
    outIndex: number,
  ) {
    const balances = this._getScaledBalances()
    const bptIndex = this.getBptIdx()

    invariant(
      bptIndex !== null,
      `ComposableStablePoolCore.calcInByOut: bptIndex not found`,
    )

    const balancesInpIndex = bptIndex < inpIndex ? inpIndex - 1 : inpIndex
    const balancesOutIndex = bptIndex < outIndex ? outIndex - 1 : outIndex

    if (!balances[balancesOutIndex] || !balances[balancesInpIndex]) {
      return Number.POSITIVE_INFINITY
    }

    let tokenAmountOut = BigInt(Math.round(amountOutDiff))
    tokenAmountOut = this._scaleUp(outIndex, tokenAmountOut)

    const inv = this.getInvariant(balances)

    if (!inv) {
      throw new BalancerV2Error(
        this.poolId,
        'ComposableStablePoolCore.calcInByOut: invariantCache is null',
      )
    }

    balances[balancesOutIndex] = MathSol.sub(
      balances[balancesOutIndex],
      tokenAmountOut,
    )

    const finalBalanceIn =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        balancesInpIndex,
      )

    if (finalBalanceIn < balances[balancesInpIndex]) {
      return Number.POSITIVE_INFINITY
    }
    let amountIn = MathSol.add(
      MathSol.sub(finalBalanceIn, balances[balancesInpIndex]),
      1n,
    )
    amountIn = MathSol.divUpFixed(amountIn, MathSol.complementFixed(this.fee))

    amountIn = this._scaleDown(inpIndex, amountIn)

    return Number(amountIn)
  }

  private _scaleDown(tokenIndex: number, tokenAmount: bigint): bigint {
    const scaleFactor = this._scaleFactor(tokenIndex)

    return MathSol.divDownFixed(tokenAmount, scaleFactor)
  }

  private _scaleUp(tokenIndex: number, tokenAmount: bigint): bigint {
    const scaleFactor = this._scaleFactor(tokenIndex)

    return MathSol.mulDownFixed(tokenAmount, scaleFactor)
  }

  private _scaleFactor(tokenIndex: number): bigint {
    invariant(this.tokenRatesCache[tokenIndex])
    invariant(this.tokens[tokenIndex])

    return MathSol.mulDownFixed(
      MathSol.ONE * BigInt(10 ** (18 - this.tokens[tokenIndex].decimals)),
      this.tokenRatesCache[tokenIndex],
    )
  }

  public getBptIdx(): number | null {
    for (const [i, token] of this.tokens.entries()) {
      if (
        isSameAddress(
          token.address as Address,
          BalV2PoolCore.getPoolAddress(this.poolId),
        )
      ) {
        return i
      }
    }
    return null
  }

  private _getScaledBalances(): bigint[] {
    const bptIndex = this.getBptIdx()
    return this.tokens
      .map((_, idx) => {
        if (idx === bptIndex) {
          return null
        }
        invariant(
          this.reserves[idx] !== undefined,
          'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
        )
        invariant(
          this.currentFlow[idx] !== undefined,
          'BalV2ComposableStableRPool.calcOutByIn: invalid reserve idx',
        )
        return this._scaleUp(
          idx,
          this.reserves[idx] + BigInt(this.currentFlow[idx]),
        )
      })
      .filter((sb) => sb !== null)
  }

  calcCurrentPriceWithoutFee(inputIndex: number, outputIndex: number): number {
    const balances = this._getScaledBalances()
    const bptIndex = this.getBptIdx()

    invariant(
      bptIndex !== null,
      `ComposableStablePoolCore.calcCurrentPriceWithoutFee: bptIndex not found`,
    )

    const balancesInpIndex = bptIndex < inputIndex ? inputIndex - 1 : inputIndex
    const balancesOutIndex =
      bptIndex < outputIndex ? outputIndex - 1 : outputIndex

    if (!balances[balancesInpIndex] || !balances[balancesOutIndex]) {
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

    const inv = this.getInvariant(balances)
    if (!inv) return 0

    const smallAmount = BigInt(10 ** this.tokens[inputIndex].decimals) // Using 1 unit (scaled to 1e6) for approximation

    const tokenAmountIn = this._scaleUp(inputIndex, smallAmount)
    balances[balancesInpIndex] = balances[balancesInpIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        balancesOutIndex,
      )

    const out = balances[balancesOutIndex] - finalBalanceOut - 1n

    return Number(this._scaleDown(outputIndex, out)) / Number(smallAmount)
  }

  public _getTokenBalanceGivenInvariantAndAllOtherBalances(
    balances: bigint[],
    invariant: bigint,
    tokenIndex: number,
  ): bigint {
    const balanceLength = BigInt(balances.length)
    const ampTimesTotal = this.getAmplificationParameter() * balanceLength
    let sum = balances[0] || 0n
    let P_D = sum * balanceLength
    for (let j = 1; j < balances.length; j++) {
      const balanceJ = balances[j] || 0n
      P_D = MathSol.divDown(
        MathSol.mul(MathSol.mul(P_D, balanceJ), balanceLength),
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
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      prevTokenBalance = tokenBalance

      tokenBalance = MathSol.divUp(
        MathSol.mul(tokenBalance, tokenBalance) + c,
        MathSol.mul(tokenBalance, 2n) + b - invariant,
      )

      const diff =
        tokenBalance > prevTokenBalance
          ? tokenBalance - prevTokenBalance
          : prevTokenBalance - tokenBalance
      if (diff <= CALC_BALANCE_SEARCH_RANGE) {
        return tokenBalance
      }
    }
    throw new BalancerV2Error(this.poolId, `STABLE_GET_BALANCE_DIDNT_CONVERGE`)
  }

  public override applyReserveChange(index: number, diff: number): void {
    super.applyReserveChange(index, diff)
    this.precalculateInvariant()
  }

  public override applyReserveDelta(indexes: number[], deltas: bigint[]): void {
    super.applyReserveDelta(indexes, deltas)
    this.precalculateInvariant()
  }

  public override updateReserves(reserves: bigint[]): void {
    super.updateReserves(reserves)
    this.precalculateInvariant()
  }

  public override updateFee(fee: bigint): void {
    super.updateFee(fee)
  }

  public override updateCore({
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    tokenRatesCache,
    ...baseParams
  }: ComposableStablePoolCoreConstructorParams) {
    super.updateCore(baseParams)
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
    this.tokenRatesCache = tokenRatesCache

    this.precalculateInvariant()
  }

  private getInvariant(balances: bigint[]): bigint | null {
    if (this.invariantCache != null) {
      return this.invariantCache
    }

    const invariant = this.calculateInvariant(balances)
    this.invariantCache = invariant
    return invariant
  }

  public override cleanTmpData(): void {
    super.cleanTmpData()
    this.invariantCache = null
  }

  createRPool(): ComposableStableRPool[] {
    const pools: ComposableStableRPool[] = []
    const bptIndex = this.getBptIdx()
    for (let i = 0; i < this.tokens.length; ++i) {
      if (i === bptIndex) continue
      for (let j = i + 1; j < this.tokens.length; ++j) {
        if (j === bptIndex) continue
        pools.push(
          new ComposableStableRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V2_STABLE_BUY,
            routeGasEstimates.BALANCER_V2_STABLE_SELL,
          ),
        )
      }
    }
    return pools
  }
}
