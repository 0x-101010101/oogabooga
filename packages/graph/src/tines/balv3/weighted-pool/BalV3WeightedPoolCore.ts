import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { MathSol } from '../../balv2/BalV2Math'
import type { RToken } from '../../types'
import { BalV3WeightedRPool } from './BalV3WeightedRPool'

export interface BalV3WeightedPoolConstructorParams {
  vault: Address
  aggregatorRouter: Address
  poolAddress: Address
  tokens: RToken[]
  fee: bigint
  reserves: bigint[]
  normalizedWeights: bigint[]
  tokenRates: bigint[]
}

export class BalV3WeightedPoolCore {
  vault: Address
  aggregatorRouter: Address
  poolAddress: Address
  tokens: RToken[]
  fee: bigint
  reserves: bigint[]
  weights: number[] = []
  normalizedWeights: bigint[] = []
  tokenRates: bigint[] = []
  currentFlow: number[] = []

  constructor({
    vault,
    aggregatorRouter,
    poolAddress,
    tokens,
    fee,
    reserves,
    normalizedWeights,
    tokenRates,
  }: BalV3WeightedPoolConstructorParams) {
    invariant(tokens.length >= 2, 'WeightedPoolCore: tokens must be >= 2')
    invariant(
      tokens.length === reserves.length &&
        tokens.length === normalizedWeights.length,
      'WeightedPoolCore: tokens/reserves/weights length mismatch',
    )

    this.vault = vault
    this.aggregatorRouter = aggregatorRouter
    this.poolAddress = poolAddress
    this.tokens = tokens
    this.fee = fee
    this.reserves = reserves.slice()
    this.normalizedWeights = normalizedWeights
    this.currentFlow = new Array(tokens.length).fill(0)
    this.tokenRates = tokenRates

    // normalize weights -> numbers that sum to 1
    const wNum = normalizedWeights.map((w) => Number(w) / 1e18)
    const sum = wNum.reduce((a, b) => a + b, 0)
    invariant(sum > 0, 'WeightedPoolCore: weights sum must be > 0')
    this.weights = wNum.map((w) => w / sum)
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
        `BalV3WeightedPoolCore.calcOutByIn: empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    if (amountInDiff <= 0) return 0

    let tokenAmountInAtomic = BigInt(Math.round(amountInDiff))
    const effectiveFee = this.fee // 1e18 fixed
    tokenAmountInAtomic =
      tokenAmountInAtomic -
      MathSol.mulUpFixed(tokenAmountInAtomic, effectiveFee)

    const inScaled = this._scaleUp(inpIndex, tokenAmountInAtomic)

    const bIn = Number(balances[inpIndex])
    const bOut = Number(balances[outIndex])
    const inAfter = Number(inScaled)
    const wIn = this.weights[inpIndex]
    const wOut = this.weights[outIndex]

    const base = bIn / (bIn + inAfter)
    const power = Math.max(0, Math.min(1, base)) ** (wIn / wOut)
    const outScaledNum = bOut * (1 - power)

    if (!Number.isFinite(outScaledNum) || outScaledNum <= 0) return 0

    const outScaled = BigInt(Math.floor(outScaledNum))
    const outAtomic = this._scaleDown(outIndex, outScaled)
    return Math.max(0, Number(outAtomic))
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

    const tokenAmountOutAtomic = BigInt(Math.round(amountOutDiff))
    const outScaled = this._scaleUp(outIndex, tokenAmountOutAtomic)

    if (outScaled >= balances[outIndex]) {
      return Number.POSITIVE_INFINITY
    }

    const bIn = Number(balances[inpIndex])
    const bOut = Number(balances[outIndex])
    const outScaledNum = Number(outScaled)
    const wIn = this.weights[inpIndex]
    const wOut = this.weights[outIndex]

    const base = bOut / (bOut - outScaledNum)
    const power = base ** (wOut / wIn)
    const inScaledNoFeeNum = bIn * (power - 1)

    if (!Number.isFinite(inScaledNoFeeNum) || inScaledNoFeeNum <= 0) {
      return Number.POSITIVE_INFINITY
    }

    const inScaledNoFee = BigInt(Math.ceil(inScaledNoFeeNum))
    const inAtomicNoFee = this._scaleDown(inpIndex, inScaledNoFee)

    const amountInWithFee = MathSol.divUpFixed(
      inAtomicNoFee,
      MathSol.complementFixed(this.fee),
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
        `BalV3WeightedPoolCore.calcCurrentPriceWithoutFee: empty reserve`,
      )
    }

    const smallAmount = BigInt(10 ** (this.tokens[inputIndex]?.decimals ?? 18))
    const inScaled = this._scaleUp(inputIndex, smallAmount)

    const bIn = Number(balances[inputIndex])
    const bOut = Number(balances[outputIndex])
    const inAfter = Number(inScaled)
    const wIn = this.weights[inputIndex]
    const wOut = this.weights[outputIndex]

    const base = bIn / (bIn + inAfter)
    const power = Math.max(0, Math.min(1, base)) ** (wIn / wOut)
    const outScaledNum = bOut * (1 - power)

    if (!Number.isFinite(outScaledNum) || outScaledNum <= 0) return 0

    const outScaled = BigInt(Math.floor(outScaledNum))
    const outAtomic = this._scaleDown(outputIndex, outScaled)

    return Number(outAtomic) / Number(smallAmount)
  }

  public updateCore(params: BalV3WeightedPoolConstructorParams) {
    invariant(
      params.tokens.length === params.reserves.length &&
        params.tokens.length === params.normalizedWeights.length,
      'WeightedPoolCore.updateCore: length mismatch',
    )
    this.tokens = params.tokens
    this.reserves = params.reserves.slice()
    this.fee = params.fee
    this.tokenRates = this.tokenRates
    this.normalizedWeights = params.normalizedWeights

    // normalize weights
    const wNum = params.normalizedWeights.map((w) => Number(w) / 1e18)
    const sum = wNum.reduce((a, b) => a + b, 0)
    invariant(sum > 0, 'WeightedPoolCore.updateCore: bad weights')
    this.weights = wNum.map((w) => w / sum)
  }

  private _scaleUp(tokenIndex: number, tokenAmount: bigint): bigint {
    invariant(
      this.tokens[tokenIndex] !== undefined,
      'WeightedPoolCore._scaleUp: bad token idx',
    )
    invariant(
      this.tokenRates[tokenIndex] !== undefined,
      'WeightedPoolCore._scaleUp: bad rate idx',
    )

    const tokenDecimals = this.tokens[tokenIndex]?.decimals ?? 18
    const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals)) // 1e18 * 10^(18-dec)
    const scaled18Amount = MathSol.mulDownFixed(tokenAmount, scalingFactor)
    return MathSol.mulDownFixed(scaled18Amount, this.tokenRates[tokenIndex])
  }

  private _scaleDown(tokenIndex: number, tokenAmount: bigint): bigint {
    invariant(
      this.tokens[tokenIndex] !== undefined,
      'WeightedPoolCore._scaleDown: bad token idx',
    )
    invariant(
      this.tokenRates[tokenIndex] !== undefined,
      'WeightedPoolCore._scaleDown: bad rate idx',
    )

    const scaled18Balance = MathSol.divDownFixed(
      tokenAmount,
      this.tokenRates[tokenIndex],
    )
    const tokenDecimals = this.tokens[tokenIndex]?.decimals ?? 18
    const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals))
    return MathSol.divDownFixed(scaled18Balance, scalingFactor)
  }

  public getScaledBalances(): bigint[] {
    return this.tokens.map((_, idx) => {
      invariant(
        this.reserves[idx] !== undefined,
        'WeightedPoolCore: invalid reserve idx',
      )
      invariant(
        this.currentFlow[idx] !== undefined,
        'WeightedPoolCore: invalid flow idx',
      )
      invariant(
        this.tokenRates[idx] !== undefined,
        'WeightedPoolCore: invalid token rate idx',
      )

      const rawAtomic = this.reserves[idx] + BigInt(this.currentFlow[idx])

      const tokenDecimals = this.tokens[idx]?.decimals ?? 18
      const scalingFactor = MathSol.ONE * BigInt(10 ** (18 - tokenDecimals))
      const scaled18 = MathSol.mulDownFixed(rawAtomic, scalingFactor)

      return MathSol.mulDownFixed(scaled18, this.tokenRates[idx])
    })
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'WeightedPoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  applyReserveDelta(indexes: number[], deltas: bigint[]) {
    invariant(
      indexes.length === deltas.length,
      'WeightedPoolCore.applyReserveDelta: indexes/deltas mismatch',
    )
    for (let i = 0; i < indexes.length; i++) {
      const index = indexes[i]
      const delta = deltas[i]
      invariant(index < this.reserves.length, 'WeightedPoolCore: bad index')
      this.reserves[index] = this.reserves[index] + delta
    }
  }

  cleanTmpData() {
    this.currentFlow = new Array(this.tokens.length).fill(0)
  }

  createRPool(): BalV3WeightedRPool[] {
    const pools: BalV3WeightedRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i) {
      for (let j = i + 1; j < this.tokens.length; ++j) {
        pools.push(
          new BalV3WeightedRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
            routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
          ),
        )
      }
    }
    return pools
  }
}
