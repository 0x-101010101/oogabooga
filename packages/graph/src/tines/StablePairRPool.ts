import type { Address } from 'viem'
import { routeGasEstimates } from '../router'
import { RPool, type RToken } from './RPool'

const ONE: bigint = 10n ** 18n
// It is always based on 18 decimals regardless of zero and one decimals
const PRICE_SAMPLE_AMOUNT = 10n ** 12n

export class StablePairRPool extends RPool {
  k: bigint
  readonly decimals0: bigint
  readonly decimals1: bigint
  readonly normalizedReserve0: bigint
  readonly normalizedReserve1: bigint
  readonly buyPrice: number
  readonly sellPrice: number

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
  ) {
    // TODO: Fill in the remaining optional parameters
    super(
      address,
      token0,
      token1,
      fee,
      reserve0,
      reserve1,
      undefined,
      routeGasEstimates.VELODROME_STABLE_BUY,
      routeGasEstimates.VELODROME_STABLE_SELL,
    )
    this.decimals0 = 10n ** BigInt(this.token0.decimals)
    this.decimals1 = 10n ** BigInt(this.token1.decimals)
    this.normalizedReserve0 = (reserve0 * ONE) / this.decimals0
    this.normalizedReserve1 = (reserve1 * ONE) / this.decimals1
    this.k = this.computeK()
    this.buyPrice = this.calcPrice(true)
    this.sellPrice = this.calcPrice(false)
  }

  computeK(): bigint {
    const x = this.normalizedReserve0
    const y = this.normalizedReserve1
    const a = (x * y) / ONE
    const b = (x * x) / ONE + (y * y) / ONE
    return (a * b) / ONE
  }

  computeF(x0: bigint, y: bigint): bigint {
    return (
      (x0 * ((((y * y) / ONE) * y) / ONE)) / ONE +
      (((((x0 * x0) / ONE) * x0) / ONE) * y) / ONE
    )
  }

  computeD(x0: bigint, y: bigint): bigint {
    return (3n * x0 * ((y * y) / ONE)) / ONE + (((x0 * x0) / ONE) * x0) / ONE
  }

  computeY(x0: bigint, xy: bigint, y: bigint): bigint {
    for (let i = 0; i < 255; i++) {
      const yPrev = y
      const k = this.computeF(x0, y)
      if (k < xy) {
        const dy = ((xy - k) * ONE) / this.computeD(x0, y)
        y = y + dy
      } else {
        const dy = ((k - xy) * ONE) / this.computeD(x0, y)
        y = y - dy
      }

      if (y > yPrev) {
        if (y - yPrev <= 1n) {
          return y
        }
      } else {
        if (yPrev - y <= 1n) {
          return y
        }
      }
    }
    return y
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const amountInAfterFees = BigInt(Math.round(amountIn * (1 - this.fee)))
    // Apply fees on amountIn
    const reserve0 = this.normalizedReserve0
    const reserve1 = this.normalizedReserve1
    const [reserveA, reserveB] = direction
      ? [reserve0, reserve1]
      : [reserve1, reserve0]

    const amountInAfterFeesNormalized = direction
      ? (amountInAfterFees * ONE) / this.decimals0
      : (amountInAfterFees * ONE) / this.decimals1

    const y =
      reserveB -
      this.computeY(amountInAfterFeesNormalized + reserveA, this.k, reserveB)

    return {
      out: Number((y * (direction ? this.decimals1 : this.decimals0)) / ONE),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const amountOutNormalized = direction
      ? (BigInt(Math.round(amountOut)) * ONE) / this.decimals1
      : (BigInt(Math.round(amountOut)) * ONE) / this.decimals0
    // Apply fees on amountIn
    const reserve0 = this.normalizedReserve0
    const reserve1 = this.normalizedReserve1
    const [reserveA, reserveB] = direction
      ? [reserve0, reserve1]
      : [reserve1, reserve0]

    const inp =
      this.computeY(reserveB - amountOutNormalized, this.k, reserveA) - reserveA

    return {
      inp: Math.floor(
        Number((inp * (direction ? this.decimals0 : this.decimals1)) / ONE) /
          (1 - this.fee),
      ),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(direction)
  }

  private calcPrice(direction: boolean) {
    const reserve0 = this.normalizedReserve0
    const reserve1 = this.normalizedReserve1
    const [reserveA, reserveB] = direction
      ? [reserve0, reserve1]
      : [reserve1, reserve0]

    const amountIn = PRICE_SAMPLE_AMOUNT
    const pricing = Number(
      !direction
        ? Number(this.decimals0) / Number(this.decimals1)
        : Number(this.decimals1) / Number(this.decimals0),
    )

    const y = reserveB - this.computeY(amountIn + reserveA, this.k, reserveB)
    return (Number(y) / Number(amountIn)) * pricing
  }
}
