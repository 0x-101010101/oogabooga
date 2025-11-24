import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import { abs } from '../math/index.js'
import { computeHybridLiquidity } from './functions/index.js'
import { RPool, TYPICAL_MINIMAL_LIQUIDITY } from './RPool.js'
import { PoolType, type RToken } from './types'

import { getBigInt, revertPositive } from './Utils.js'

export class ConstantProductRPool extends RPool {
  reserve0Number: number
  reserve1Number: number

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    buyGasCost: number,
    sellGasCost: number,
  ) {
    super(
      address,
      token0,
      token1,
      fee,
      reserve0,
      reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      buyGasCost,
      sellGasCost,
    )
    this.reserve0Number = Number(reserve0 || '0')
    this.reserve1Number = Number(reserve1 || '0')
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve0Number = Number(res0)
    this.reserve1 = res1
    this.reserve1Number = Number(res1)
  }

  updateFee(newFee: number) {
    this.fee = newFee
  }

  addReserves(res0: bigint, res1: bigint): boolean {
    const updatedRes0 = this.reserve0 + res0
    const updatedRes1 = this.reserve1 + res1
    if (updatedRes0 < 0n || updatedRes1 < 0n) {
      logger.info('CPP: adding negative reserves', {
        address: this.address,
        token0Addr: this.token0.address,
        token0: this.token0.symbol,
        token1Addr: this.token1.address,
        currRes0: this.reserve0,
        addRes0: res0,
        currRes1: this.reserve1,
        addRes1: res1,
      })
      return false
    }
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  override poolType(): PoolType {
    return PoolType.Classic
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const x = direction ? this.reserve0Number : this.reserve1Number
    const y = direction ? this.reserve1Number : this.reserve0Number
    const out = (y * amountIn) / (x / (1 - this.fee) + amountIn)
    if (y - out < this.minLiquidity) {
      throw new LowLiquidityError('CP', 'Low liquidity')
    }
    return {
      out,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const x = direction ? this.reserve0Number : this.reserve1Number
    const y = direction ? this.reserve1Number : this.reserve0Number
    const amountInWithoutFee = Math.floor(amountIn * (1 - this.fee) * 1000) // rounding of amount without fee
    const out = (y * amountInWithoutFee) / (x * 1000 + amountInWithoutFee)
    return Math.floor(out) // rounding of output
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const x = direction ? this.reserve0Number : this.reserve1Number
    const y = direction ? this.reserve1Number : this.reserve0Number
    if (y - amountOut < this.minLiquidity)
      // not possible swap
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }

    const input = (x * amountOut) / (1 - this.fee) / (y - amountOut)
    return {
      inp: input,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(0, direction, false)
  }

  calcPrice(
    amountIn: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    const x = direction ? this.reserve0Number : this.reserve1Number
    const y = direction ? this.reserve1Number : this.reserve0Number
    const oneMinusFee = takeFeeIntoAccount ? 1 - this.fee : 1
    const xf = x / oneMinusFee
    return (y * xf) / (xf + amountIn) / (xf + amountIn)
  }

  calcInputByPrice(
    price: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    const x = direction ? this.reserve0Number : this.reserve1Number
    const y = direction ? this.reserve1Number : this.reserve0Number
    const oneMinusFee = takeFeeIntoAccount ? 1 - this.fee : 1
    const xf = x / oneMinusFee
    return Math.sqrt(y * xf * price) - xf // TODO: or y*xf/price ???
  }

  getLiquidity() {
    return Math.sqrt(this.reserve0Number * this.reserve1Number)
  }
}

export class HybridRPool extends RPool {
  readonly A: number
  readonly A_PRECISION = 100
  D: bigint // set it to 0 if reserves are changed !!

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    A: number,
    reserve0: bigint,
    reserve1: bigint,
  ) {
    super(address, token0, token1, fee, reserve0, reserve1)
    this.A = A
    this.D = 0n
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.D = 0n
    this.reserve0 = res0
    this.reserve1 = res1
  }

  override poolType(): PoolType {
    return PoolType.Curve
  }

  computeLiquidity(): bigint {
    if (this.D !== 0n) return this.D // already calculated

    const r0 = this.reserve0
    const r1 = this.reserve1

    return computeHybridLiquidity(r0, r1, this.A)
    // if (r0 === 0n && r1 === 0n) return 0n

    // const s = r0 + r1
    // const nA = BigInt(this.A * 2)
    // let prevD
    // let D = s

    // for (let i = 0; i < 256; i++) {
    //   const dP = D.mul(D).div(r0).mul(D).div(r1).div(4)
    //   prevD = D
    //   D = nA
    //     .mul(s)
    //     .div(this.A_PRECISION)
    //     .add(dP.mul(2))
    //     .mul(D)
    //     .div(nA.div(this.A_PRECISION).sub(1).mul(D).add(dP.mul(3)))
    //   if (D.sub(prevD).abs().lte(1)) {
    //     break
    //   }
    // }
    // this.D = D
    // return D
  }

  computeY(x: bigint): bigint {
    const D = this.computeLiquidity()

    const nA = BigInt(this.A * 2)

    const c =
      (((D * D) / (x * 2n)) * D) / ((nA * 2n) / BigInt(this.A_PRECISION))
    const b = (D * BigInt(this.A_PRECISION)) / nA + x

    let yPrev
    let y = D
    for (let i = 0; i < 256; i++) {
      yPrev = y

      y = (y * y + c) / (y * 2n + b - D)
      if (abs(y - yPrev) <= 1) {
        break
      }
    }
    return y
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const xBI = direction ? this.reserve0 : this.reserve1
    const yBI = direction ? this.reserve1 : this.reserve0
    const xNewBI = xBI + getBigInt(amountIn * (1 - this.fee))
    const yNewBI = this.computeY(xNewBI)
    const dy = Number.parseInt((yBI - yNewBI).toString(), 10)
    if (Number.parseInt(yNewBI.toString(), 10) < this.minLiquidity) {
      throw new LowLiquidityError('Hybrid', 'Low liquidity')
    }

    return {
      out: dy,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const xBI = direction ? this.reserve0 : this.reserve1
    const yBI = direction ? this.reserve1 : this.reserve0
    let yNewBI = yBI - getBigInt(amountOut)
    if (yNewBI < 1n)
      // lack of precision
      yNewBI = 1n

    const xNewBI = this.computeY(yNewBI)
    const input = Math.round(
      Number.parseInt((xNewBI - xBI).toString(), 10) / (1 - this.fee),
    )

    //if (input < 1) input = 1
    return {
      inp: input,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(0, direction, false)
  }

  calcPrice(
    amountIn: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    const xBI = direction ? this.reserve0 : this.reserve1
    const x = Number.parseInt(xBI.toString(), 10)
    const oneMinusFee = takeFeeIntoAccount ? 1 - this.fee : 1
    const D = Number.parseInt(this.computeLiquidity().toString(), 10)
    const A = this.A / this.A_PRECISION
    const xI = x + amountIn
    const b = 4 * A * xI + D - 4 * A * D
    const ac4 = (D * D * D) / xI
    const Ds = Math.sqrt(b * b + 4 * A * ac4)
    const res = (0.5 - (2 * b - ac4 / xI) / Ds / 4) * oneMinusFee
    return res
  }

  calcInputByPrice(
    price: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
    hint = 1,
  ): number {
    // TODO:  (x:number) => this.calcPrice(x, !direction, takeFeeIntoAccount)  ???
    return revertPositive(
      (x: number) => 1 / this.calcPrice(x, direction, takeFeeIntoAccount),
      price,
      hint,
    )
  }
}
