import invariant from 'tiny-invariant'
import { routeGasEstimates } from '../../router'
import { BurveRPool } from './BurveRPool'
import {
  BurveVaultError,
  MinSwapAmount,
  SwapPastBounds,
  TooSmallError,
  VTooSmallError,
} from './errors'
import type { MultiPool } from './MultiPool'
import {
  type BurveBalances,
  MIN_SWAP_AMOUNT,
  NOM_BALANCE_DE_MINIMUS,
  ONE_18,
} from './types'
import { Value } from './Value'

export class Closure {
  public readonly cid: number
  public balances: BurveBalances
  public target: bigint
  public currentFlow: bigint[]
  public readonly multiPool: MultiPool

  constructor({
    cid,
    balances,
    target,
    multiPool,
  }: {
    cid: number
    balances: BurveBalances
    target: bigint
    multiPool: MultiPool
  }) {
    this.multiPool = multiPool
    this.cid = cid
    this.balances = balances
    this.target = target
    this.currentFlow = Array(balances.length).fill(0n)
  }

  get UUID(): string {
    return `${this.multiPool.metadata.address}-${this.cid}`
  }

  cleanTmpData() {
    this.currentFlow = Array(this.balances.length).fill(0n)
    this.multiPool.cleanTmpData()
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      `Closure[${this.UUID}].applyReserveChange: invalid index`,
    )

    // Convert real units to nominal units
    const token = this.multiPool.metadata.tokens[index]
    const nominalDiff = this.multiPool.adjustor.toNominal(
      token,
      BigInt(diff),
      false,
    )

    this.currentFlow[index] += nominalDiff
    // Keep the multiPool's vault withdrawal counter in real units
    this.multiPool.applyReserveChange(index, diff)
  }

  getBalance(idx: number): bigint {
    invariant(
      this.currentFlow[idx] !== undefined,
      `Closure[${this.UUID}].getBalance.currentFlow ${idx}`,
    )
    invariant(
      this.balances[idx] !== undefined,
      `Closure[${this.UUID}].getBalance.closureState.balances ${idx}`,
    )

    return this.balances[idx] + this.currentFlow[idx]
  }

  simSwap(inIdx: number, outIdx: number, amountIn: bigint): [bigint, bigint] {
    if (amountIn >= 0n && amountIn < MIN_SWAP_AMOUNT) {
      throw new MinSwapAmount(this.UUID, 'In amount less than min swap amount')
    }

    if (amountIn > 0n) {
      amountIn =
        (amountIn * BigInt((1 - this.multiPool.getTax(inIdx, outIdx)) * 1e18)) /
        ONE_18
    }

    // Sanity check input
    if (amountIn > 0n) {
      const maxBalanceIn = this.getMaxX(inIdx)
      if (this.getBalance(inIdx) + amountIn > maxBalanceIn) {
        throw new SwapPastBounds(
          this.UUID,
          'In balance more than max in balance',
        )
      }
    } else {
      const minBalanceIn = this.getMinX(inIdx)
      if (this.getBalance(inIdx) + amountIn < minBalanceIn) {
        throw new SwapPastBounds(
          this.UUID,
          'In balance less than min in balance',
        )
      }
    }

    const valueChange =
      this.v(inIdx, this.getBalance(inIdx) + amountIn) - this.v(inIdx)
    const currentValue = this.v(outIdx)
    const outBalance = this.x(outIdx, currentValue - valueChange)
    let outAmount = outBalance - this.getBalance(outIdx)

    if (amountIn > 0) {
      const minBalanceOut = this.getMinX(outIdx)
      if (outBalance < minBalanceOut) {
        throw new SwapPastBounds(
          this.UUID,
          'Out balance less than min out balance',
        )
      }
    } else {
      const maxBalanceOut = this.getMaxX(outIdx)
      if (outBalance > maxBalanceOut) {
        throw new SwapPastBounds(
          this.UUID,
          'Out balance more than max out balance',
        )
      }
    }

    if (amountIn > 0) {
      amountIn =
        (amountIn * ONE_18) /
        BigInt((1 - this.multiPool.getTax(inIdx, outIdx)) * 1e18)
    } else {
      outAmount =
        (outAmount * ONE_18) /
        BigInt((1 - this.multiPool.getTax(inIdx, outIdx)) * 1e18)
    }

    if (amountIn < 0n && outAmount < MIN_SWAP_AMOUNT) {
      throw new MinSwapAmount(this.UUID, 'Out amount less than min swap amount')
    }

    return [amountIn, outAmount]
  }

  // Price of y/x in nominal terms.
  getPrice(xIdx: number, yIdx: number): number {
    const yv = this.virtualBalance(yIdx)
    const xv = this.virtualBalance(xIdx)
    const yvt = this.virtualTarget(yIdx)
    const xvt = this.virtualTarget(xIdx)

    return (Number(yv * xvt) / Number(xv * yvt)) ** 2
  }

  calcOutByIn(amountIn: number, index0: number, index1: number): number {
    const tokenIn = this.multiPool.getToken(index0)
    const tokenOut = this.multiPool.getToken(index1)

    const nominalIn = this.multiPool.adjustor.toNominal(
      tokenIn,
      BigInt(amountIn),
      false,
    )

    const [_, nominalOut] = this.simSwap(index0, index1, nominalIn)

    const amountOut = Number(
      this.multiPool.adjustor.toReal(
        tokenOut,
        nominalOut < 0n ? -nominalOut : nominalOut,
        false,
      ),
    )

    const vault = this.multiPool.metadata.vaults[index1]
    // important: this only works for single closure swaps.
    // A multi hop swap through multiple closures should compare the cumulative amount out against the vault max withdraw.
    // As the vault max withdraw is a per multi pool limit.
    if (
      vault.hasWithdrawLimit &&
      this.multiPool.getVaultWithdrawalCounter(index1) + amountOut >
        vault.totalAssets
    ) {
      throw new BurveVaultError(this.UUID, 'Insufficient liquidity')
    }

    return amountOut
  }
  calcInByOut(amountOut: number, index0: number, index1: number): number {
    if (amountOut < 0) {
      throw new Error('Amount out must be positive')
    }

    const tokenIn = this.multiPool.getToken(index0)
    const tokenOut = this.multiPool.getToken(index1)

    const vault = this.multiPool.metadata.vaults[index1]
    if (
      vault.hasWithdrawLimit &&
      this.multiPool.getVaultWithdrawalCounter(index1) + amountOut >
        vault.totalAssets
    ) {
      throw new BurveVaultError(this.UUID, 'Insufficient liquidity')
    }

    const nominalOut = this.multiPool.adjustor.toNominal(
      tokenOut,
      BigInt(amountOut),
      false,
    )
    const [_, nominalIn] = this.simSwap(index1, index0, -nominalOut)

    return Number(this.multiPool.adjustor.toReal(tokenIn, nominalIn, true))
  }

  calcCurrentPriceWithoutFee(index0: number, index1: number): number {
    // nOut / nIn
    const nominalPrice = this.getPrice(index0, index1)
    const tokenIn = this.multiPool.getToken(index0)
    const tokenOut = this.multiPool.getToken(index1)

    const nominalFactor = 10n ** 18n
    const realIn = this.multiPool.adjustor.toReal(tokenIn, nominalFactor, false)
    const realOut = this.multiPool.adjustor.toReal(
      tokenOut,
      nominalFactor,
      false,
    )

    return (nominalPrice * Number(realOut)) / Number(realIn)
  }

  v(idx: number, x?: bigint): bigint {
    x = x ?? this.getBalance(idx)
    let v
    try {
      v = Value.v(this.target, this.getEs(idx), x)
    } catch (e) {
      if (e instanceof VTooSmallError) {
        throw new TooSmallError(this.UUID)
      }
      throw e
    }
    return v ?? 0n
  }

  x(idx: number, value: bigint) {
    return Value.x(this.target, this.getEs(idx), value)
  }

  getEs(idx: number): bigint {
    invariant(this.multiPool.es[idx] !== undefined)
    return this.multiPool.es[idx]
  }

  vD(idx: number) {
    return Value.virtualCap(this.target, this.getEs(idx)) - this.v(idx)
  }

  virtualBalance(idx: number, x?: bigint) {
    x = x ?? this.getBalance(idx)
    return Value.virtualBalance(this.target, this.getEs(idx), x)
  }

  virtualTarget(idx: number) {
    return Value.virtualTarget(this.target, this.getEs(idx))
  }

  virtualCap(idx: number) {
    return Value.virtualCap(this.target, this.getEs(idx))
  }

  getMinX(xIdx: number): bigint {
    return (
      (Value.minXPerT(this.getEs(xIdx)) * this.target) / ONE_18 +
      NOM_BALANCE_DE_MINIMUS
    )
  }

  getMaxX(_xIdx: number): bigint {
    return this.target * 2n - NOM_BALANCE_DE_MINIMUS
  }

  createBurveRPools(): BurveRPool[] {
    const pools: BurveRPool[] = []
    for (let i = 0; i < this.balances.length; ++i) {
      if (this.balances[i] === 0n) continue
      for (let j = i + 1; j < this.balances.length; ++j) {
        if (this.balances[j] === 0n) continue
        pools.push(
          new BurveRPool(
            this.multiPool,
            this.cid,
            i,
            j,
            routeGasEstimates.BURVE_SELL,
            routeGasEstimates.BURVE_BUY,
          ),
        )
      }
    }

    return pools
  }
}
