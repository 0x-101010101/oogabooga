import type { Address } from 'viem'
import { routeGasEstimates } from '../../router/index.js'
import { PoolType, RPool, type RToken } from '../RPool.js'
import { HyperBrickError } from './error.js'
import type { BinMap } from './types.js'

export class HyperBrickRPool extends RPool {
  readonly ONE = 10n ** 18n
  readonly Q128 = 2n ** 128n
  readonly BPS = 10_000n
  readonly MAX_ID = 0xffffff // 16777215 sentinel used by Joe
  readonly FEE_DEN = this.BPS * this.BPS // 1e10

  readonly router: Address
  readonly activeId: number
  readonly binStep: number
  readonly baseFactorBps: bigint
  readonly binsF: BinMap
  readonly binsB: BinMap
  readonly isValidPairX: boolean
  readonly isValidPairY: boolean

  constructor(
    address: Address,
    router: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    activeId: number,
    binStep: number,
    baseFactorBps: bigint,
    isValidPairX: boolean,
    isValidPairY: boolean,
    binsF: BinMap,
    binsB: BinMap,
  ) {
    super(
      address,
      token0,
      token1,
      Number(baseFactorBps) * binStep, // change
      reserve0,
      reserve1,
      undefined,
      routeGasEstimates.HYPERBRICK_BUY,
      routeGasEstimates.HYPERBRICK_SELL,
    )
    this.router = router
    this.binStep = binStep
    this.baseFactorBps = baseFactorBps
    this.isValidPairX = isValidPairX
    this.isValidPairY = isValidPairY
    this.binsF = binsF
    this.binsB = binsB
    this.activeId = activeId
  }

  private getBinOrThrow(id: number, swapForY: boolean) {
    return swapForY ? this.binsF[id] : this.binsB[id]
  }

  private feeNumer(): bigint {
    const numer = this.baseFactorBps * BigInt(this.binStep)
    if (numer >= this.FEE_DEN)
      throw new HyperBrickError(this.uniqueID(), 'fee >= 100%, swap impossible')
    return numer
  }

  getSwapOut(
    amountIn: bigint,
    swapForY: boolean,
  ): { amountInLeft: bigint; amountOut: bigint; fee: bigint } {
    if (amountIn <= 0n) return { amountInLeft: 0n, amountOut: 0n, fee: 0n }

    const totalFee = this.feeNumer()

    let id = this.activeId
    let amountsInLeft = amountIn
    let amountOut = 0n
    let fee = 0n

    while (amountsInLeft > 0n) {
      const binReserves = this.getBinOrThrow(id, swapForY)
      if (!binReserves) break

      const price = (binReserves.priceQ128x128 * this.ONE) / this.Q128
      if (price <= 0n) break

      const binReserveOut = swapForY
        ? binReserves.reserveY
        : binReserves.reserveX
      if (binReserveOut === 0n) {
        const nextId = swapForY ? binReserves.nextForY : binReserves.nextForX
        if (nextId === id) break
        if (nextId === 0 || nextId === this.MAX_ID) {
          throw new HyperBrickError(
            this.uniqueID(),
            `Insufficient liquidity in pool reserves: ${this.reserve0}, ${this.reserve1}, amount ${amountIn}`,
          )
        }
        id = nextId
        continue
      }

      const amountInWithoutFeeAll =
        (amountsInLeft * (this.FEE_DEN - totalFee)) / this.FEE_DEN

      const maxAmountIn = swapForY
        ? (amountInWithoutFeeAll * price) / this.ONE
        : (amountInWithoutFeeAll * this.ONE) / price

      if (maxAmountIn === 0n) {
        const feeAmount = (amountsInLeft * totalFee) / this.FEE_DEN
        fee += feeAmount
        amountsInLeft = 0n
        break
      }

      const amountOutOfBin =
        maxAmountIn < binReserveOut ? maxAmountIn : binReserveOut

      const amountInWithoutFee = swapForY
        ? (amountOutOfBin * this.ONE + price - 1n) / price
        : (amountOutOfBin * price + this.ONE - 1n) / this.ONE

      let amountInWithFees =
        (amountInWithoutFee * this.FEE_DEN + (this.FEE_DEN - totalFee) - 1n) /
        (this.FEE_DEN - totalFee)

      if (amountInWithFees > amountsInLeft) amountInWithFees = amountsInLeft

      const amountInWithoutFeeUsed =
        (amountInWithFees * (this.FEE_DEN - totalFee)) / this.FEE_DEN
      const feeAmount = amountInWithFees - amountInWithoutFeeUsed

      const amountOutFromEff = swapForY
        ? (amountInWithoutFeeUsed * price) / this.ONE
        : (amountInWithoutFeeUsed * this.ONE) / price

      const realizedOut =
        amountOutFromEff < amountOutOfBin ? amountOutFromEff : amountOutOfBin

      amountsInLeft -= amountInWithFees
      amountOut += realizedOut
      fee += feeAmount

      if (realizedOut === binReserveOut) {
        const nextId = swapForY ? binReserves.nextForY : binReserves.nextForX
        if (nextId === id) break
        if (nextId === 0 || nextId === this.MAX_ID) {
          throw new HyperBrickError(
            this.uniqueID(),
            `Insufficient liquidity in pool reserves: ${this.reserve0}, ${this.reserve1}, amount ${amountIn}`,
          )
        }
        id = nextId
      }
    }

    amountOut = (amountOut * 99999n) / 100000n

    return {
      amountInLeft: amountsInLeft,
      amountOut,
      fee,
    }
  }

  getSwapIn(
    amountOut: bigint,
    swapForY: boolean,
  ): { amountOutLeft: bigint; amountIn: bigint; fee: bigint } {
    if (amountOut <= 0n) return { amountOutLeft: 0n, amountIn: 0n, fee: 0n }

    let id = this.activeId
    let amountOutLeft = amountOut
    let amountIn = 0n
    let fee = 0n

    const totalFee = this.feeNumer()
    const effDenBps = this.FEE_DEN - totalFee

    while (amountOutLeft > 0n) {
      const startOutLeft = amountOutLeft
      const startId = id

      const binReserves = this.getBinOrThrow(id, swapForY)
      if (!binReserves) break

      const price = (binReserves.priceQ128x128 * this.ONE) / this.Q128
      if (price <= 0n) break

      const binReservesOut = swapForY
        ? binReserves.reserveY
        : binReserves.reserveX
      if (binReservesOut === 0n) {
        const nextId = swapForY ? binReserves.nextForY : binReserves.nextForX
        if (nextId === id) break
        if (nextId === 0 || nextId === this.MAX_ID) {
          throw new HyperBrickError(
            this.uniqueID(),
            `Insufficient liquidity in pool reserves: ${this.reserve0}, ${this.reserve1}, amount ${amountOut}`,
          )
        }
        id = nextId
        continue
      }

      const amountOutOfBin =
        amountOutLeft < binReservesOut ? amountOutLeft : binReservesOut
      if (amountOutOfBin === 0n) break

      const amountInWithoutFee = swapForY
        ? (amountOutOfBin * this.ONE + price - 1n) / price
        : (amountOutOfBin * price + this.ONE - 1n) / this.ONE

      const amountInWithFees =
        (amountInWithoutFee * this.FEE_DEN + effDenBps - 1n) / effDenBps
      if (amountInWithFees === 0n) break

      const amountInWithoutFeeHere =
        (amountInWithFees * effDenBps) / this.FEE_DEN
      const feeAmount = amountInWithFees - amountInWithoutFeeHere

      amountIn += amountInWithFees
      fee += feeAmount
      amountOutLeft -= amountOutOfBin

      if (amountOutOfBin === binReservesOut) {
        const nextId = swapForY ? binReserves.nextForY : binReserves.nextForX
        if (nextId === id) break
        if (nextId === 0 || nextId === this.MAX_ID) {
          throw new HyperBrickError(
            this.uniqueID(),
            `Insufficient liquidity in pool reserves: ${this.reserve0}, ${this.reserve1}, amount ${amountOut}`,
          )
        }
        id = nextId
      }

      if (amountOutLeft === startOutLeft && id === startId) break
    }

    return { amountOutLeft, amountIn, fee }
  }

  calcCurrentPriceWithoutFee(direction: boolean) {
    const p = (1 + this.binStep / 10_000) ** (this.activeId - 8388608)
    const spotPrice = p * 10 ** (this.token0.decimals - this.token1.decimals)
    return direction ? spotPrice : 1 / spotPrice
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve1 = res1
  }

  addReserves(res0: bigint, res1: bigint): boolean {
    const updatedRes0 = this.reserve0 + res0
    const updatedRes1 = this.reserve1 + res1
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  override poolType(): PoolType {
    return PoolType.HyperBrick
  }

  calcOutByIn(_amountIn: number, direction: boolean) {
    const amountIn = BigInt(Math.floor(_amountIn))
    return {
      out: Number(this.getSwapOut(amountIn, direction).amountOut),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(_amountOut: number, direction: boolean) {
    const amountOut = BigInt(Math.floor(_amountOut))
    const { amountIn } = this.getSwapIn(amountOut, direction)
    return {
      inp: Number(amountIn),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }
}
