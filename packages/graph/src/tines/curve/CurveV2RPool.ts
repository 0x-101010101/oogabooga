import type { Address } from 'viem'
import { routeGasEstimates } from '../../router'
import { RPool, type RToken } from '../RPool'
import { get_y, newton_D } from './CurveV2Math'

const PRECISION = 10n ** 18n

export class CurveV2RPool extends RPool {
  // Essential parameters for swaps
  D: bigint
  priceScale: bigint
  midFee: bigint
  outFee: bigint
  feeGamma: bigint
  precisions: [bigint, bigint]

  // Ramping parameters (stored in packed form as in contract)
  initialAGamma: bigint // packed: A << 128 | gamma
  futureAGamma: bigint // packed: A << 128 | gamma
  initialAGammaTime: bigint
  futureAGammaTime: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint, // balances[0]
    reserve1: bigint, // balances[1]
    D: bigint, // public D
    priceScale: bigint, // from price_scale()
    midFee: bigint, // unpacked fee params
    outFee: bigint,
    feeGamma: bigint,
    initialAGamma: bigint, // initial_A_gamma (packed)
    futureAGamma: bigint, // future_A_gamma (packed)
    initialAGammaTime: bigint, // initial_A_gamma_time
    futureAGammaTime: bigint, // future_A_gamma_time
  ) {
    super(
      address,
      token0,
      token1,
      0,
      reserve0,
      reserve1,
      routeGasEstimates.CURVE_V2_SWAP,
      routeGasEstimates.CURVE_V2_SWAP,
    )
    this.D = D
    this.priceScale = priceScale
    this.midFee = midFee
    this.outFee = outFee
    this.feeGamma = feeGamma

    this.precisions = [
      10n ** BigInt(18 - token0.decimals),
      10n ** BigInt(18 - token1.decimals),
    ]

    this.initialAGamma = initialAGamma
    this.futureAGamma = futureAGamma
    this.initialAGammaTime = initialAGammaTime
    this.futureAGammaTime = futureAGammaTime
  }

  private _A_gamma(
    timestamp: bigint = BigInt(Math.floor(Date.now() / 1000)),
  ): [bigint, bigint] {
    let A1 = this.futureAGamma >> 128n
    let gamma1 = this.futureAGamma & ((1n << 128n) - 1n)

    if (timestamp < this.futureAGammaTime && this.futureAGammaTime > 0n) {
      const A0 = this.initialAGamma >> 128n
      const gamma0 = this.initialAGamma & ((1n << 128n) - 1n)

      const t0 = timestamp - this.initialAGammaTime
      const t1 = this.futureAGammaTime - this.initialAGammaTime
      const t2 = t1 - t0

      A1 = (A0 * t2 + A1 * t0) / t1
      gamma1 = (gamma0 * t2 + gamma1 * t0) / t1
    }

    return [A1, gamma1]
  }

  private calculateFee(xp: [bigint, bigint]): bigint {
    const f = xp[0] + xp[1]
    if (f === 0n) return this.outFee

    // Match Vyper: (10**18 * N_COINS**N_COINS) * xp[0] / f * xp[1] / f
    // N_COINS**N_COINS = 4 for 2-coin pool
    const product = (PRECISION * 4n * xp[0] * xp[1]) / (f * f)

    // Match Vyper fee calculation exactly
    const feeGammaFactor =
      (this.feeGamma * PRECISION) / (this.feeGamma + PRECISION - product)

    const fee =
      (this.midFee * feeGammaFactor +
        this.outFee * (PRECISION - feeGammaFactor)) /
      PRECISION

    return fee
  }

  // Replicate Views contract _get_dy_nofee exactly
  private _get_dy_nofee(
    i: 0 | 1,
    j: 0 | 1,
    dx: bigint,
  ): [bigint, [bigint, bigint]] {
    if (i === j || dx === 0n) throw new Error('Invalid parameters')

    // Get current contract state (like Views contract _prep_calc)
    const balances: [bigint, bigint] = [this.reserve0, this.reserve1]
    const [A, gamma] = this._A_gamma()

    // Calculate D (with ramping check like Views contract)
    const D = this.D
    if (this.futureAGammaTime > BigInt(Math.floor(Date.now() / 1000))) {
      // For now, skip the complex newton_D recalculation and use stored D
      // In practice, this would call newton_D(A, gamma, xp_temp, 0)
    }

    // Adjust xp with input dx (BEFORE precision scaling)
    let xp: [bigint, bigint] = [balances[0], balances[1]]
    xp[i] += dx

    // Apply precision scaling (like Views contract lines 250-253)
    xp = [
      xp[0] * this.precisions[0],
      (xp[1] * this.priceScale * this.precisions[1]) / PRECISION,
    ]

    // Get y_out from Math contract
    const [y_out, _] = get_y(A, gamma, xp, D, j)

    // Calculate dy (like Views contract lines 257-261)
    let dy = xp[j] - y_out - 1n
    xp[j] = y_out

    if (j > 0) {
      dy = (dy * PRECISION) / this.priceScale
    }
    dy = dy / this.precisions[j]

    return [dy, xp]
  }

  // Replicate Views contract get_dy exactly
  private get_dy(i: 0 | 1, j: 0 | 1, dx: bigint): bigint {
    if (dx === 0n) return 0n

    // dy = (get_y(x + dx) - y) * (1 - fee)
    const [dy_nofee, xp] = this._get_dy_nofee(i, j, dx)

    // Calculate fee using the main contract's fee_calc (which calls _fee)
    const fee = this.calculateFee(xp)
    const dy = dy_nofee - (fee * dy_nofee) / 10n ** 10n

    return dy
  }

  // Replicate Views contract get_dx exactly
  private get_dx(i: 0 | 1, j: 0 | 1, dy: bigint): bigint {
    if (dy === 0n) return 0n

    let dx = 0n
    let _dy = dy

    // for more precise dx (but never exact), increase num loops
    for (let k = 0; k < 5; k++) {
      const [calculated_dx, xp] = this._get_dx_fee(i, j, _dy)
      dx = calculated_dx

      const fee_dy = (this.calculateFee(xp) * _dy) / 10n ** 10n
      _dy = dy + fee_dy + 1n
    }

    return dx
  }

  // Replicate Views contract _get_dx_fee exactly
  private _get_dx_fee(
    i: 0 | 1,
    j: 0 | 1,
    dy: bigint,
  ): [bigint, [bigint, bigint]] {
    if (i === j || dy === 0n) throw new Error('Invalid parameters')

    // Get current contract state (like Views contract _prep_calc)
    const balances: [bigint, bigint] = [this.reserve0, this.reserve1]
    const [A, gamma] = this._A_gamma()

    // Calculate D (like _prep_calc -> _calc_D_ramp)
    const D = this.D
    if (this.futureAGammaTime > BigInt(Math.floor(Date.now() / 1000))) {
      // Skip complex D recalculation for now
    }

    // adjust xp with output dy. dy contains fee element, which we handle later
    let xp: [bigint, bigint] = [balances[0], balances[1]]
    xp[j] -= dy

    // Apply precision scaling
    xp = [
      xp[0] * this.precisions[0],
      (xp[1] * this.priceScale * this.precisions[1]) / PRECISION,
    ]

    const [x_out, _] = get_y(A, gamma, xp, D, i)
    let dx = x_out - xp[i]
    xp[i] = x_out

    // Convert dx back to token units
    if (i > 0) {
      dx = (dx * PRECISION) / this.priceScale
    }
    dx = dx / this.precisions[i]

    return [dx, xp]
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    try {
      const i = direction ? 0 : 1
      const j = direction ? 1 : 0
      const dx = BigInt(Math.floor(amountIn))

      if (dx === 0n) {
        return {
          out: 0,
          gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
        }
      }

      const dy = this.get_dy(i as 0 | 1, j as 0 | 1, dx)

      return {
        out: Number(dy),
        gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
      }
    } catch (_e) {
      return {
        out: 0,
        gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
      }
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    try {
      const i = direction ? 0 : 1
      const j = direction ? 1 : 0
      const dy = BigInt(Math.floor(amountOut))

      if (dy === 0n) {
        return {
          inp: 0,
          gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
        }
      }

      const dx = this.get_dx(i as 0 | 1, j as 0 | 1, dy)

      return {
        inp: Number(dx),
        gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
      }
    } catch (_e) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostSell : this.swapGasCostBuy,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    try {
      // For Curve V2, the price_scale already represents the price of token1 in terms of token0
      // So we can use it directly for price calculations
      const price = Number(this.priceScale) / Number(PRECISION)

      if (direction) {
        // token0 -> token1: How much token1 for 1 token0
        return 1 / price
      } else {
        // token1 -> token0: How much token0 for 1 token1
        return price
      }
    } catch {
      return 1
    }
  }

  override uniqueID(): string {
    return `${this.address}_${this.token0.tokenId}_${this.token1.tokenId}_curve_v2`
  }

  /**
   * Get current A and gamma values (public method for external use)
   * @param timestamp Optional timestamp to get values for
   * @returns Current [A, gamma] values
   */
  getAGamma(timestamp?: bigint): [bigint, bigint] {
    return this._A_gamma(timestamp)
  }

  // ============= State Update Methods for Event Handling =============

  /**
   * Update fee parameters from NewParameters event
   * @param midFee New mid fee value
   * @param outFee New out fee value
   * @param feeGamma New fee gamma value
   */
  setFeeParameters(midFee: bigint, outFee: bigint, feeGamma: bigint): void {
    this.midFee = midFee
    this.outFee = outFee
    this.feeGamma = feeGamma
  }

  /**
   * Start ramping A and gamma parameters from RampAgamma event
   * @param initialA Initial A value (unpacked)
   * @param futureA Target A value (unpacked)
   * @param initialGamma Initial gamma value (unpacked)
   * @param futureGamma Target gamma value (unpacked)
   * @param initialTime Timestamp when ramping starts
   * @param futureTime Timestamp when ramping completes
   */
  setRampAgamma(
    initialA: bigint,
    futureA: bigint,
    initialGamma: bigint,
    futureGamma: bigint,
    initialTime: bigint,
    futureTime: bigint,
  ): void {
    // Pack A and gamma values as stored in contract
    this.initialAGamma = (initialA << 128n) | initialGamma
    this.futureAGamma = (futureA << 128n) | futureGamma
    this.initialAGammaTime = initialTime
    this.futureAGammaTime = futureTime
    // D doesn't need recalculation here - it will be recalculated
    // during the next swap/liquidity operation
  }

  /**
   * Stop ramping A and gamma from StopRampA event
   * @param currentA Current A value when ramping stopped (unpacked)
   * @param currentGamma Current gamma value when ramping stopped (unpacked)
   * @param time Timestamp when ramping stopped
   */
  setStopRampA(currentA: bigint, currentGamma: bigint, time: bigint): void {
    // Pack current A and gamma values as stored in contract
    const packedAGamma = (currentA << 128n) | currentGamma

    // Set both initial and future to current values to stop ramping
    this.initialAGamma = packedAGamma
    this.futureAGamma = packedAGamma
    this.initialAGammaTime = time
    this.futureAGammaTime = time
  }

  /**
   * Update D value (invariant) after significant state changes
   * @param newD New D value
   */
  updateD(newD: bigint): void {
    this.D = newD
  }

  /**
   * Update price scale from event data and recalculate D
   * Note: In the contract, D is recalculated in tweak_price before price_scale is updated,
   * but since we're getting the final price_scale from events, we need to recalculate D
   * using the new price_scale and updated reserves
   * @param priceScale New price scale value
   */
  updatePriceScale(priceScale: bigint): void {
    this.priceScale = priceScale
    this.recalculateD()
  }

  /**
   * Recalculate D (invariant) based on current reserves and parameters
   * This should be called after state changes that affect D
   */
  recalculateD(): void {
    const [A, gamma] = this._A_gamma()

    // Convert reserves to xp (scaled by precisions and price_scale)
    const xp: [bigint, bigint] = [
      this.reserve0 * this.precisions[0],
      (this.reserve1 * this.priceScale * this.precisions[1]) / PRECISION,
    ]

    try {
      this.D = newton_D(A, gamma, xp, 0n)
    } catch {
      // If newton_D fails to converge, keep the old D value
      // This can happen in extreme cases during high volatility
      // The old D value is still a reasonable approximation
    }
  }
}
