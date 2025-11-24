import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import LowLiquidityError from '../../error/LowLiquidityError'
import type { RToken } from '../types'
import { CurveStableRPool } from './CurveStableRPool'

/**
 * Curve pool asset types
 */
export enum CurveAssetType {
  /** Standard ERC20 token with no additional features */
  Standard = 0,
  /** Token with rate oracle (e.g., wstETH, cbETH) */
  Oracle = 1,
  /** Token with rebase (e.g., stETH) */
  Rebasing = 2,
  /** ERC4626 token with convertToAssets method (e.g., sDAI) */
  ERC4626 = 3,
}

export type CurveStablePoolCoreConstructorParams = {
  poolAddress: Address
  tokens: RToken[]
  fee: bigint
  reserves: bigint[]
  rateMultipliers: bigint[]
  offpegFeeMultiplier?: bigint
  initialA: bigint
  futureA: bigint
  initialATime: bigint
  futureATime: bigint
  poolAssetTypes: CurveAssetType[]
  swapGasCostBuy: number
  swapGasCostSell: number
}

export class CurveStablePoolCore {
  currentFlow: number[]
  readonly poolAddress: Address
  tokens: RToken[]
  fee: bigint
  reserves: bigint[]
  rateMultipliers: bigint[]
  offpegFeeMultiplier: bigint
  initialA: bigint
  futureA: bigint
  initialATime: bigint
  futureATime: bigint
  containsRebasingTokens: boolean
  poolAssetTypes: CurveAssetType[]
  swapGasCostBuy: number
  swapGasCostSell: number

  // Curve constants from the Vyper contract
  static readonly PRECISION = 10n ** 18n
  static readonly FEE_DENOMINATOR = 10n ** 10n
  static readonly A_PRECISION = 100n
  static readonly MAX_COINS = 8

  constructor({
    poolAddress,
    tokens,
    fee,
    reserves,
    rateMultipliers,
    offpegFeeMultiplier,
    initialA,
    futureA,
    initialATime,
    futureATime,
    poolAssetTypes,
    swapGasCostBuy,
    swapGasCostSell,
  }: CurveStablePoolCoreConstructorParams) {
    this.poolAddress = poolAddress
    this.tokens = tokens
    this.reserves = reserves
    this.fee = fee
    // A should be stored as A * A_PRECISION to match Vyper contract
    this.rateMultipliers = rateMultipliers
    this.offpegFeeMultiplier =
      offpegFeeMultiplier ?? CurveStablePoolCore.FEE_DENOMINATOR
    this.containsRebasingTokens = poolAssetTypes.some(
      (type) => type === CurveAssetType.Rebasing,
    )
    this.poolAssetTypes = poolAssetTypes
    this.currentFlow = this.reserves.map(() => 0)

    // Time-variant A parameters
    this.initialA = initialA
    this.futureA = futureA
    this.initialATime = initialATime
    this.futureATime = futureATime
    this.swapGasCostBuy = swapGasCostBuy
    this.swapGasCostSell = swapGasCostSell

    invariant(
      tokens.length <= CurveStablePoolCore.MAX_COINS,
      `CurveStablePoolCore: too many tokens (${tokens.length} > ${CurveStablePoolCore.MAX_COINS})`,
    )
    invariant(
      tokens.length === reserves.length,
      'CurveStablePoolCore: tokens and reserves length mismatch',
    )
  }

  /**
   * Apply reserve change for a specific token index
   */
  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'CurveStablePoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  /**
   * Clean temporary data
   */
  cleanTmpData() {
    this.currentFlow = this.reserves.map(() => 0)
  }

  /**
   * Get current balances including flow (similar to _balances() in Vyper)
   */
  private _balances(): bigint[] {
    return this.tokens.map((_, idx) => {
      const reserve = this.reserves[idx]!
      const flow = BigInt(this.currentFlow[idx]!)
      return reserve + flow
    })
  }

  /**
   * Apply rate multipliers to balances (similar to _xp_mem in Vyper)
   */
  private _xp_mem(balances: bigint[]): bigint[] {
    return balances.map((balance, i) => {
      const rateMultiplier = this.rateMultipliers[i]!
      return (balance * rateMultiplier) / CurveStablePoolCore.PRECISION
    })
  }

  /**
   * Calculate invariant D (matching get_D from Vyper contract)
   */
  private get_D(xp: bigint[], amp: bigint): bigint {
    const N_COINS = BigInt(xp.length)

    let S = 0n
    for (const x of xp) {
      S += x
    }

    if (S === 0n) {
      return 0n
    }

    let D = S
    const Ann = amp * N_COINS

    for (let _i = 0; _i < 255; _i++) {
      let D_P = D
      for (const x of xp) {
        D_P = (D_P * D) / x
      }
      // Divide by N_COINS^N_COINS at the end
      D_P = D_P / N_COINS ** N_COINS

      const Dprev = D

      // Match Vyper formula exactly
      D =
        (((Ann * S) / CurveStablePoolCore.A_PRECISION + D_P * N_COINS) * D) /
        (((Ann - CurveStablePoolCore.A_PRECISION) * D) /
          CurveStablePoolCore.A_PRECISION +
          (N_COINS + 1n) * D_P)

      // Converged
      if (D > Dprev) {
        if (D - Dprev <= 1n) {
          return D
        }
      } else {
        if (Dprev - D <= 1n) {
          return D
        }
      }
    }

    throw new Error('CurveStablePoolCore.get_D: did not converge')
  }

  /**
   * Calculate y given other balances and invariant D (matching get_y from Vyper)
   */
  private get_y(
    i: number,
    j: number,
    x: bigint,
    xp: bigint[],
    _amp: bigint,
    _D: bigint,
  ): bigint {
    const N_COINS = BigInt(xp.length)
    invariant(i !== j, 'CurveStablePoolCore.get_y: i cannot equal j')
    invariant(
      j >= 0 && j < xp.length,
      'CurveStablePoolCore.get_y: j out of bounds',
    )
    invariant(
      i >= 0 && i < xp.length,
      'CurveStablePoolCore.get_y: i out of bounds',
    )

    // Done by solving quadratic equation iteratively.
    // x_1**2 + x1 * (sum' - (A*n**n - 1) * D / (A * n**n)) = D ** (n + 1) / (n ** (2 * n) * prod' * A)
    // x_1**2 + b*x_1 = c

    // x_1 = (x_1**2 + c) / (2*x_1 + b)

    const amp = _amp // _amp is already with A_PRECISION
    const Ann = amp * N_COINS
    let c = _D
    let S_ = 0n
    let _x = 0n

    for (let _i = 0; _i < xp.length; _i++) {
      if (_i === i) {
        _x = x
      } else if (_i !== j) {
        _x = xp[_i]!
      } else {
        continue
      }
      S_ += _x
      c = (c * _D) / (_x * N_COINS)
    }

    c = (c * _D * CurveStablePoolCore.A_PRECISION) / (Ann * N_COINS)
    const b = S_ + (_D * CurveStablePoolCore.A_PRECISION) / Ann // - D
    let y_prev = 0n
    let y = _D

    for (let _i = 0; _i < 255; _i++) {
      y_prev = y
      y = (y * y + c) / (2n * y + b - _D)
      // Converged
      if (y > y_prev) {
        if (y - y_prev <= 1n) {
          return y
        }
      } else {
        if (y_prev - y <= 1n) {
          return y
        }
      }
    }

    throw new Error('CurveStablePoolCore.get_y: did not converge')
  }

  /**
   * Calculate dynamic fee based on pool state (matching _dynamic_fee from Vyper)
   */
  private _dynamicFee(xpi: bigint, xpj: bigint, baseFee: bigint): bigint {
    if (this.offpegFeeMultiplier <= CurveStablePoolCore.FEE_DENOMINATOR) {
      return baseFee
    }

    const xps2 = (xpi + xpj) ** 2n

    // Correct order of operations matching Vyper
    const numerator = this.offpegFeeMultiplier * baseFee
    const denominator =
      ((this.offpegFeeMultiplier - CurveStablePoolCore.FEE_DENOMINATOR) *
        4n *
        xpi *
        xpj) /
        xps2 +
      CurveStablePoolCore.FEE_DENOMINATOR

    return numerator / denominator
  }

  /**
   * Calculate output amount for exchange (implementing the core exchange logic from Vyper)
   */
  public calcOutByIn(
    amountInDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    const balances = this._balances()
    const xp = this._xp_mem(balances)

    if (xp[inpIndex] === 0n || xp[outIndex] === 0n) {
      throw new LowLiquidityError(
        `${this.poolAddress}_${inpIndex}_${outIndex}`,
        `CurveStablePoolCore.calcOutByIn: empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    let dx = BigInt(Math.round(amountInDiff))

    // Apply rate multiplier to input
    dx = (dx * this.rateMultipliers[inpIndex]!) / CurveStablePoolCore.PRECISION

    const amp = this._A() // Get time-variant A parameter
    const D = this.get_D(xp, amp)

    // Calculate x (new input balance)
    const x = xp[inpIndex]! + dx

    // Calculate y (new output balance)
    const y = this.get_y(inpIndex, outIndex, x, xp, amp, D)

    // Calculate dy (output amount)
    let dy = xp[outIndex]! - y - 1n // Subtract 1 for rounding

    // Apply dynamic fee using current balances (matching Vyper reference)
    const dynamicFee = this._dynamicFee(
      (xp[inpIndex]! + x) / 2n, // average input balance (as in Vyper line 924)
      (xp[outIndex]! + y) / 2n, // average output balance (as in Vyper line 924)
      this.fee,
    )
    dy = dy - (dy * dynamicFee) / CurveStablePoolCore.FEE_DENOMINATOR

    // Convert back from rate multiplier
    dy = (dy * CurveStablePoolCore.PRECISION) / this.rateMultipliers[outIndex]!

    return Number(dy)
  }

  /**
   * Calculate input amount for a given output (matching Views contract _get_dx)
   */
  public calcInByOut(
    amountOutDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    const balances = this._balances()
    const xp = this._xp_mem(balances)

    if (xp[inpIndex] === 0n || xp[outIndex] === 0n) {
      return Number.POSITIVE_INFINITY
    }

    const dy = BigInt(Math.round(amountOutDiff))
    const amp = this._A()
    const D = this.get_D(xp, amp)

    // Apply rate multiplier to output amount (matching Views contract line 2267)
    const dy_with_fee =
      (dy * this.rateMultipliers[outIndex]!) / CurveStablePoolCore.PRECISION +
      1n

    // Calculate dynamic fee using current balances (matching Views contract line 2272)
    const base_fee = this.fee
    const fee = this._dynamicFee(xp[inpIndex]!, xp[outIndex]!, base_fee)

    // Calculate y (matching Views contract line 2274)
    const denominator = CurveStablePoolCore.FEE_DENOMINATOR - fee
    if (denominator <= 0n) {
      return Number.POSITIVE_INFINITY
    }

    const y =
      xp[outIndex]! -
      (dy_with_fee * CurveStablePoolCore.FEE_DENOMINATOR) / denominator

    // Calculate x using get_y (matching Views contract line 2275)
    const x = this.get_y(outIndex, inpIndex, y, xp, amp, D)

    // Return dx (matching Views contract line 2276)
    const dx = x - xp[inpIndex]!
    if (dx < 0n) {
      return Number.POSITIVE_INFINITY
    }

    return Number(
      (dx * CurveStablePoolCore.PRECISION) / this.rateMultipliers[inpIndex]!,
    )
  }

  /**
   * Calculate current price without fee for two tokens
   */
  calcCurrentPriceWithoutFee(inputIndex: number, outputIndex: number): number {
    const balances = this._balances()

    if (balances[inputIndex] === 0n || balances[outputIndex] === 0n) {
      throw new LowLiquidityError(
        `${this.poolAddress}_${inputIndex}_${outputIndex}`,
        `CurveStablePoolCore.calcCurrentPriceWithoutFee: empty reserve input ${inputIndex} output ${outputIndex}`,
      )
    }

    invariant(this.tokens[inputIndex])
    // Use a small amount for price calculation (1 unit of input token)
    const smallAmount = BigInt(10 ** this.tokens[inputIndex].decimals)

    // Calculate how much output we get for the small input (without fee)
    const xp = this._xp_mem(balances)
    const dx =
      (smallAmount * this.rateMultipliers[inputIndex]!) /
      CurveStablePoolCore.PRECISION

    const amp = this._A() // Get time-variant A parameter
    const D = this.get_D(xp, amp)

    const x = xp[inputIndex]! + dx
    const y = this.get_y(inputIndex, outputIndex, x, xp, amp, D)

    let dy = xp[outputIndex]! - y - 1n

    // Don't apply fee for price calculation
    dy =
      (dy * CurveStablePoolCore.PRECISION) / this.rateMultipliers[outputIndex]!

    return Number(dy) / Number(smallAmount)
  }

  createRPool(): CurveStableRPool[] {
    const pools: CurveStableRPool[] = []

    for (let i = 0; i < this.tokens.length; i++) {
      for (let j = i + 1; j < this.tokens.length; j++) {
        pools.push(
          new CurveStableRPool(
            this,
            i,
            j,
            this.swapGasCostBuy,
            this.swapGasCostSell,
          ),
        )
      }
    }

    return pools
  }

  /**
   * Update a single reserve value (used when processing swap/liquidity events)
   */
  updateReserve(index: number, newReserve: bigint) {
    invariant(
      newReserve >= 0n,
      'CurveStablePoolCore.updateReserve: reserve cannot be negative',
    )
    invariant(
      index >= 0 && index < this.reserves.length,
      `CurveStablePoolCore.updateReserve: invalid index ${index}`,
    )
    this.reserves[index] = newReserve
  }

  /**
   * Start ramping A from current value to target value (matching RampA event)
   */
  rampA(futureA: bigint, futureTime: bigint) {
    const currentTime = BigInt(Math.floor(Date.now() / 1000))
    this.initialA = this._A() // Current A value (may be mid-ramp)
    this.futureA = futureA * CurveStablePoolCore.A_PRECISION // Store with precision
    this.initialATime = currentTime
    this.futureATime = futureTime
  }

  /**
   * Stop ramping A at current value (matching StopRampA event)
   */
  stopRampA() {
    const currentTime = BigInt(Math.floor(Date.now() / 1000))
    const currentA = this._A()
    this.initialA = currentA
    this.futureA = currentA
    this.initialATime = currentTime
    this.futureATime = currentTime
  }

  /**
   * Update fee parameter (used when processing ApplyNewFee events)
   */
  setFee(newFee: bigint) {
    this.fee = newFee
  }

  /**
   * Update offpeg fee multiplier parameter
   */
  setOffpegFeeMultiplier(newOffpegFeeMultiplier: bigint) {
    this.offpegFeeMultiplier = newOffpegFeeMultiplier
  }

  /**
   * Update rate multipliers (used when processing rate changes)
   */
  setRateMultipliers(newRateMultipliers: bigint[]) {
    invariant(
      newRateMultipliers.length === this.tokens.length,
      'CurveStablePoolCore.setRateMultipliers: rate multipliers length mismatch',
    )
    this.rateMultipliers = [...newRateMultipliers]
  }

  /**
   * Get the amplification parameter A at the current time, considering any active ramping
   * (matching _A() method from Vyper contract)
   */
  private _A(timestamp?: bigint): bigint {
    // If no timestamp provided, use current time
    const currentTime = timestamp ?? BigInt(Math.floor(Date.now() / 1000))

    const t1 = this.futureATime
    const A1 = this.futureA

    if (currentTime < t1) {
      const A0 = this.initialA
      const t0 = this.initialATime
      if (A1 > A0) {
        return A0 + ((A1 - A0) * (currentTime - t0)) / (t1 - t0)
      } else {
        return A0 - ((A0 - A1) * (currentTime - t0)) / (t1 - t0)
      }
    }

    return A1
  }
}
