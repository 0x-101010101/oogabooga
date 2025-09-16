import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { BalancerV3Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { MathSol } from '../../balv2/BalV2Math'
import type { RToken } from '../../types'
import { BalV3StableRPool } from './BalV3StableRPool'

export interface BalV3StablePoolConstructorParams {
  vault: Address
  aggregatorRouter: Address
  poolAddress: Address
  tokens: RToken[]
  fee: bigint // 18 decimals
  reserves: bigint[]
  ampPrecision: bigint
  startAmplificationValue: bigint
  endAmplificationValue: bigint
  startAmplificationChangeTime: bigint
  endAmplificationChangeTime: bigint
  tokenRates: bigint[] // Token rates from vault
  tokenRatesProviders: Address[]
  invariant?: bigint
  maxSurgeFeePercentage: bigint // 18 decimals
  surgeThresholdPercentage: bigint // 18 decimals
}

export class BalV3StablePoolCore {
  vault: Address
  aggregatorRouter: Address
  poolAddress: Address
  tokens: RToken[]
  fee: bigint
  reserves: bigint[]
  ampPrecision: bigint
  startAmplificationValue = 0n
  endAmplificationValue = 0n
  startAmplificationChangeTime = 0n
  endAmplificationChangeTime = 0n
  tokenRates: bigint[] = []
  tokenRatesProviders: Address[] = []
  currentFlow: number[] = []
  public invariantCache: bigint | null

  maxSurgeFeePercentage: bigint
  surgeThresholdPercentage: bigint

  private static readonly AMP_PRECISION = 1000n // 1e3

  constructor({
    vault,
    aggregatorRouter,
    poolAddress,
    tokens,
    fee,
    reserves,
    ampPrecision,
    startAmplificationValue,
    endAmplificationValue,
    startAmplificationChangeTime,
    endAmplificationChangeTime,
    tokenRates,
    tokenRatesProviders,
    invariant,
    maxSurgeFeePercentage,
    surgeThresholdPercentage,
  }: BalV3StablePoolConstructorParams) {
    this.vault = vault
    this.aggregatorRouter = aggregatorRouter
    this.poolAddress = poolAddress
    this.tokens = tokens
    this.fee = fee
    this.reserves = reserves
    this.ampPrecision = ampPrecision
    this.startAmplificationValue = startAmplificationValue
    this.endAmplificationValue = endAmplificationValue
    this.startAmplificationChangeTime = startAmplificationChangeTime
    this.endAmplificationChangeTime = endAmplificationChangeTime
    this.tokenRates = tokenRates
    this.tokenRatesProviders = tokenRatesProviders
    this.currentFlow = new Array(tokens.length).fill(0)

    this.maxSurgeFeePercentage = maxSurgeFeePercentage || 0n
    this.surgeThresholdPercentage = surgeThresholdPercentage || 0n
    if (invariant) {
      this.invariantCache = invariant
    } else {
      const balances = this.getScaledBalances()
      this.invariantCache = this.calculateInvariant(balances)
    }
  }

  public calculateInvariant(balances: bigint[]): bigint | null {
    let sum = 0n
    const numTokens = BigInt(balances.length)

    for (const balance of balances) {
      sum = MathSol.add(sum, balance)
    }

    if (sum === 0n) {
      return 0n
    }

    let prevInvariant = 0n
    let invariant = sum

    const amp = this.getAmplificationParameter()
    const ampTimesTotal = MathSol.mul(amp, numTokens)

    for (let i = 0; i < 255; ++i) {
      let P_D = invariant
      for (let j = 0; j < balances.length; ++j) {
        const balanceJ = balances[j] || 0n
        P_D = MathSol.mul(P_D, invariant) / MathSol.mul(balanceJ, numTokens)
      }
      prevInvariant = invariant

      const numerator = MathSol.mul(
        MathSol.divDown(
          MathSol.mul(ampTimesTotal, sum),
          BalV3StablePoolCore.AMP_PRECISION,
        ) + MathSol.mul(P_D, numTokens),
        invariant,
      )

      const denominator =
        MathSol.divDown(
          MathSol.mul(
            ampTimesTotal - BalV3StablePoolCore.AMP_PRECISION,
            invariant,
          ),
          BalV3StablePoolCore.AMP_PRECISION,
        ) + MathSol.mul(numTokens + 1n, P_D)

      invariant = MathSol.divDown(numerator, denominator)

      if (invariant > prevInvariant) {
        if (invariant - prevInvariant <= 1) {
          return invariant
        }
      } else if (prevInvariant - invariant <= 1) {
        return invariant
      }
    }

    return null
  }

  /**
   * Forces recalculation of the invariant and updates the cache.
   * This should be called whenever state changes that affect the invariant calculation.
   */
  public precalculateInvariant(): void {
    const balances = this.getScaledBalances()
    this.invariantCache = this.calculateInvariant(balances)
  }

  public getAmplificationParameter(): bigint {
    const currentTimestamp = BigInt(Math.floor(Date.now() / 1000))

    if (currentTimestamp < this.endAmplificationChangeTime) {
      try {
        if (this.endAmplificationValue > this.startAmplificationValue) {
          const valueDelta =
            this.endAmplificationValue - this.startAmplificationValue
          const timeDelta = currentTimestamp - this.startAmplificationChangeTime
          const totalTimeDelta =
            this.endAmplificationChangeTime - this.startAmplificationChangeTime

          return (
            this.startAmplificationValue +
            (valueDelta * timeDelta) / totalTimeDelta
          )
        } else {
          const valueDelta =
            this.startAmplificationValue - this.endAmplificationValue
          const timeDelta = currentTimestamp - this.startAmplificationChangeTime
          const totalTimeDelta =
            this.endAmplificationChangeTime - this.startAmplificationChangeTime

          return (
            this.startAmplificationValue -
            (valueDelta * timeDelta) / totalTimeDelta
          )
        }
      } catch {
        return this.endAmplificationValue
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

  public handleAmplificationValueStopped(currentValue: bigint) {
    this.endAmplificationValue = currentValue
    this.startAmplificationChangeTime = 0n
    this.endAmplificationChangeTime = 0n
    this.precalculateInvariant()
  }

  public updateTokenRates(rates: bigint[]) {
    this.tokenRates = rates
    this.precalculateInvariant()
  }

  private calculateImbalance(balances: bigint[]): bigint {
    if (balances.length === 0) return 0n

    // Find median
    const sorted = [...balances].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    const median = sorted[Math.floor(sorted.length / 2)]

    let totalBalance = 0n
    let totalDiff = 0n

    for (const balance of balances) {
      totalBalance += balance
      totalDiff += balance > median ? balance - median : median - balance
    }

    if (totalBalance === 0n) return 0n

    return MathSol.divDown(totalDiff * MathSol.ONE, totalBalance)
  }

  public calculateSurgeFee(
    amountIn: bigint,
    inpIndex: number,
    outIndex: number,
  ): bigint {
    if (!this.surgeThresholdPercentage && !this.maxSurgeFeePercentage) {
      return this.fee
    }

    const balances = this.getScaledBalances()
    const currentImbalance = this.calculateImbalance(balances)

    const scaledAmountIn = this._scaleUp(inpIndex, amountIn)
    const postSwapBalances = [...balances]
    postSwapBalances[inpIndex] = postSwapBalances[inpIndex] + scaledAmountIn

    const inv = this.invariantCache
    if (!inv) return this.fee

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        postSwapBalances,
        inv,
        outIndex,
      )
    postSwapBalances[outIndex] = finalBalanceOut

    const newImbalance = this.calculateImbalance(postSwapBalances)

    const isSurging =
      newImbalance > currentImbalance &&
      newImbalance > this.surgeThresholdPercentage

    if (!isSurging) {
      return this.fee
    }

    const feeRange = this.maxSurgeFeePercentage - this.fee
    const imbalanceAboveThreshold = newImbalance - this.surgeThresholdPercentage
    const thresholdComplement = MathSol.ONE - this.surgeThresholdPercentage

    const surgeFeeComponent = MathSol.divDown(
      MathSol.mul(feeRange, imbalanceAboveThreshold),
      thresholdComplement,
    )

    return this.fee + surgeFeeComponent
  }

  public calcOutByIn(
    amountInDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    const balances = this.getScaledBalances()

    if (!balances[inpIndex] || !balances[outIndex]) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolAddress}_${inpIndex}_${outIndex}`,
        `BalV3StablePoolCore.calcOutByIn: empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    if (amountInDiff <= 0) {
      return 0
    }

    let tokenAmountIn = BigInt(Math.round(amountInDiff))

    const effectiveFee = this.calculateSurgeFee(
      tokenAmountIn,
      inpIndex,
      outIndex,
    )

    tokenAmountIn =
      tokenAmountIn - MathSol.mulUpFixed(tokenAmountIn, effectiveFee)

    tokenAmountIn = this._scaleUp(inpIndex, tokenAmountIn)

    const inv = this.getInvariant(balances)

    if (!inv) {
      throw new BalancerV3Error(
        this.poolAddress,
        'BalV3StablePoolCore.calcOutByIn: invariantCache is null',
      )
    }

    balances[inpIndex] = balances[inpIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outIndex,
      )
    let out = balances[outIndex] - finalBalanceOut - 1n

    out = this._scaleDown(outIndex, out)

    return Math.max(0, Number(out))
  }

  public calcInByOut(
    amountOutDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    const balances = this.getScaledBalances()

    if (!balances[outIndex] || !balances[inpIndex]) {
      return Number.POSITIVE_INFINITY
    }

    let tokenAmountOut = BigInt(Math.round(amountOutDiff))
    tokenAmountOut = this._scaleUp(outIndex, tokenAmountOut)

    const inv = this.getInvariant(balances)

    if (!inv) {
      throw new BalancerV3Error(
        this.poolAddress,
        'BalV3StablePoolCore.calcInByOut: invariantCache is null',
      )
    }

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
      1n,
    )

    amountIn = this._scaleDown(inpIndex, amountIn)

    const effectiveFee = this.calculateSurgeFee(amountIn, inpIndex, outIndex)

    const amountInWithFee = MathSol.divUpFixed(
      amountIn,
      MathSol.complementFixed(effectiveFee),
    )

    return Number(amountInWithFee)
  }

  public calcCurrentPriceWithoutFee(
    inputIndex: number,
    outputIndex: number,
  ): number {
    const balances = this.getScaledBalances()

    if (!balances[inputIndex] || !balances[outputIndex]) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolAddress}_${inputIndex}_${outputIndex}`,
        `BalV3StablePoolCore.calcCurrentPriceWithoutFee: empty reserve input ${inputIndex} output ${outputIndex}`,
      )
    }

    invariant(
      this.tokens[inputIndex],
      'BalV3StablePoolCore.calcCurrentPriceWithoutFee: invalid tokens inputIndex',
    )
    invariant(
      this.tokens[outputIndex],
      'BalV3StablePoolCore.calcCurrentPriceWithoutFee: invalid tokens outputIndex',
    )

    const inv = this.getInvariant(balances)
    if (!inv) return 0

    const smallAmount = BigInt(10 ** this.tokens[inputIndex].decimals)

    const tokenAmountIn = this._scaleUp(inputIndex, smallAmount)
    balances[inputIndex] = balances[inputIndex] + tokenAmountIn

    const finalBalanceOut =
      this._getTokenBalanceGivenInvariantAndAllOtherBalances(
        balances,
        inv,
        outputIndex,
      )

    const out = balances[outputIndex] - finalBalanceOut - 1n

    return Number(this._scaleDown(outputIndex, out)) / Number(smallAmount)
  }

  public updateFee(newFee: bigint) {
    this.fee = newFee
  }

  public updateCore(params: BalV3StablePoolConstructorParams) {
    this.tokens = params.tokens
    this.reserves = params.reserves
    this.fee = params.fee
    this.ampPrecision = params.ampPrecision
    this.startAmplificationValue = params.startAmplificationValue
    this.endAmplificationValue = params.endAmplificationValue
    this.startAmplificationChangeTime = params.startAmplificationChangeTime
    this.endAmplificationChangeTime = params.endAmplificationChangeTime
    this.tokenRates = params.tokenRates
    this.maxSurgeFeePercentage = params.maxSurgeFeePercentage
    this.surgeThresholdPercentage = params.surgeThresholdPercentage

    this.precalculateInvariant()
  }

  private _scaleDown(tokenIndex: number, tokenAmount: bigint): bigint {
    invariant(
      this.tokenRates[tokenIndex] !== undefined,
      'BalV3StablePoolCore._scaleDown: invalid token rate idx',
    )

    const scaled18Balance = MathSol.divDownFixed(
      tokenAmount,
      this.tokenRates[tokenIndex],
    )

    const tokenDecimals = this.tokens[tokenIndex]?.decimals ?? 18
    const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals))
    return MathSol.divDownFixed(scaled18Balance, scalingFactor)
  }

  private _scaleUp(tokenIndex: number, tokenAmount: bigint): bigint {
    invariant(
      this.tokenRates[tokenIndex] !== undefined,
      'BalV3StablePoolCore._scaleUp: invalid token rate idx',
    )

    const tokenDecimals = this.tokens[tokenIndex]?.decimals ?? 18
    const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals))
    const scaled18Amount = MathSol.mulDownFixed(tokenAmount, scalingFactor)

    return MathSol.mulDownFixed(scaled18Amount, this.tokenRates[tokenIndex])
  }

  public getScaledBalances(): bigint[] {
    return this.tokens.map((_, idx) => {
      invariant(
        this.reserves[idx] !== undefined,
        'BalV3StablePoolCore: invalid reserve idx',
      )
      invariant(
        this.currentFlow[idx] !== undefined,
        'BalV3StablePoolCore: invalid flow idx',
      )
      invariant(
        this.tokenRates[idx] !== undefined,
        'BalV3StablePoolCore: invalid token rate idx',
      )

      const rawBalance = this.reserves[idx] + BigInt(this.currentFlow[idx])

      const tokenDecimals = this.tokens[idx]?.decimals ?? 18
      const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals))

      const scaled18Balance = MathSol.mulDownFixed(rawBalance, scalingFactor)

      return MathSol.mulDownFixed(scaled18Balance, this.tokenRates[idx])
    })
  }

  private _getTokenBalanceGivenInvariantAndAllOtherBalances(
    balances: bigint[],
    invariant: bigint,
    tokenIndex: number,
  ): bigint {
    const numTokens = BigInt(balances.length)
    const ampTimesTotal = this.getAmplificationParameter() * numTokens

    let sum = balances[0] || 0n
    let P_D = (balances[0] || 0n) * numTokens

    for (let j = 1; j < balances.length; j++) {
      const balanceJ = balances[j] || 0n
      P_D = MathSol.divDown(
        MathSol.mul(MathSol.mul(P_D, balanceJ), numTokens),
        invariant,
      )
      sum = sum + balanceJ
    }
    const balanceTokenIndex = balances[tokenIndex] || 0n
    sum = sum - balanceTokenIndex

    const inv2 = MathSol.mul(invariant, invariant)
    if (!ampTimesTotal || !P_D) {
      throw new BalancerV3Error(
        this.poolAddress,
        `Pre ZERO_DIVISION validation: AmplificationParameter-${ampTimesTotal} P_D-${P_D}`,
      )
    }

    const c = MathSol.mul(
      MathSol.divUpRaw(
        MathSol.mul(inv2, BalV3StablePoolCore.AMP_PRECISION),
        MathSol.mul(ampTimesTotal, P_D),
      ),
      balanceTokenIndex,
    )

    const b =
      sum +
      MathSol.divDown(
        MathSol.mul(invariant, BalV3StablePoolCore.AMP_PRECISION),
        ampTimesTotal,
      )

    let prevTokenBalance = 0n
    let tokenBalance = MathSol.divUpRaw(inv2 + c, invariant + b)

    for (let i = 0; i < 255; i++) {
      prevTokenBalance = tokenBalance

      tokenBalance = MathSol.divUpRaw(
        MathSol.mul(tokenBalance, tokenBalance) + c,
        MathSol.mul(tokenBalance, 2n) + b - invariant,
      )

      if (tokenBalance > prevTokenBalance) {
        if (tokenBalance - prevTokenBalance <= 1) {
          return tokenBalance
        }
      } else if (prevTokenBalance - tokenBalance <= 1) {
        return tokenBalance
      }
    }
    throw new BalancerV3Error(
      this.poolAddress,
      `STABLE_GET_BALANCE_DIDNT_CONVERGE`,
    )
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'BalV3StablePoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
    this.precalculateInvariant()
  }

  applyReserveDelta(indexes: number[], deltas: bigint[]) {
    invariant(
      indexes.length === deltas.length,
      'BalV3StablePoolCore.applyReserveDelta: indexes and deltas length mismatch',
    )
    for (let i = 0; i < indexes.length; i++) {
      const index = indexes[i]
      const delta = deltas[i]
      invariant(
        index < this.reserves.length,
        'BalV3StablePoolCore.applyReserveDelta: invalid index',
      )
      this.reserves[index] = this.reserves[index] + delta
    }

    this.precalculateInvariant()
  }

  cleanTmpData() {
    this.currentFlow = new Array(this.tokens.length).fill(0)
    this.invariantCache = null
  }

  private getInvariant(balances: bigint[]): bigint | null {
    if (this.invariantCache != null) {
      return this.invariantCache
    }

    const invariant = this.calculateInvariant(balances)
    this.invariantCache = invariant
    return invariant
  }

  createRPool(): BalV3StableRPool[] {
    const pools: BalV3StableRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i) {
      for (let j = i + 1; j < this.tokens.length; ++j) {
        pools.push(
          new BalV3StableRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V3_STABLE_SWAP,
            routeGasEstimates.BALANCER_V3_STABLE_SWAP,
          ),
        )
      }
    }
    return pools
  }
}
