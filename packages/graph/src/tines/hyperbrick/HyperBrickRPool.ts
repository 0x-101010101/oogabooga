import type { Address } from 'viem'
import { routeGasEstimates } from '../../router/index.js'
import { PoolType, RPool, type RToken } from '../RPool.js'
import type { BinMap } from './types.js'

export class HyperBrickRPool extends RPool {
  readonly ONE = 10n ** 18n
  readonly Q128 = 2n ** 128n
  readonly BPS = 10_000n
  readonly MAX_ID = 0xffffff // 16777215 sentinel used by Joe
  readonly FEE_DEN = this.BPS * this.BPS

  readonly router: Address
  readonly activeId: number
  readonly binStep: number
  readonly baseFactorBps: bigint
  readonly binsF: BinMap
  readonly binsB: BinMap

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
    binsF: BinMap,
    binsB: BinMap,
  ) {
    super(
      address,
      token0,
      token1,
      0, // change
      reserve0,
      reserve1,
      Number(BigInt(0) * 10000n),
      routeGasEstimates.BROWN_FI_BUY,
      routeGasEstimates.BROWN_FI_SELL,
    )
    this.router = router
    this.binStep = binStep
    this.baseFactorBps = baseFactorBps
    this.binsF = binsF
    this.binsB = binsB
    this.activeId = activeId
  }

  private getBinOrThrow(id: number, direction: boolean) {
    return direction ? this.binsB[id] : this.binsF[id]
  }

  private feeNumer(): bigint {
    const numer = this.baseFactorBps * BigInt(this.binStep)
    if (numer >= this.FEE_DEN) throw new Error('fee >= 100%, swap impossible')
    return numer
  }

  getSwapOut(
    amountIn: bigint,
    swapForY: boolean,
  ): { amountInLeft: bigint; amountOut: bigint; fee: bigint } {
    if (amountIn <= 0n) return { amountInLeft: 0n, amountOut: 0n, fee: 0n }

    let id = this.activeId
    let inLeft = amountIn
    let outTotal = 0n
    let feeTotal = 0n
    const feeNumer = this.feeNumer()

    while (inLeft > 0n) {
      const bin = this.getBinOrThrow(id, swapForY)
      if (!bin) break

      const yPerX_1e18 = (bin.priceQ128x128 * this.ONE) / this.Q128
      if (yPerX_1e18 <= 0n) break

      const availOut = swapForY ? bin.reserveY : bin.reserveX
      if (availOut === 0n) {
        const nextId = swapForY ? bin.nextForY : bin.nextForX
        if (nextId === id || nextId === 0 || nextId === this.MAX_ID) break
        id = nextId
        continue
      }

      const inEffAll = (inLeft * (this.FEE_DEN - feeNumer)) / this.FEE_DEN
      const outByInput = swapForY
        ? (inEffAll * yPerX_1e18) / this.ONE
        : (inEffAll * this.ONE) / yPerX_1e18

      if (outByInput === 0n) {
        const feeHere = (inLeft * feeNumer) / this.FEE_DEN
        feeTotal += feeHere
        inLeft = 0n
        break
      }

      const outHere = outByInput < availOut ? outByInput : availOut
      const inEffNeeded = swapForY
        ? (outHere * this.ONE + yPerX_1e18 - 1n) / yPerX_1e18
        : (outHere * yPerX_1e18 + this.ONE - 1n) / this.ONE

      let grossInNeeded =
        (inEffNeeded * this.FEE_DEN + (this.FEE_DEN - feeNumer) - 1n) /
        (this.FEE_DEN - feeNumer)

      if (grossInNeeded > inLeft) grossInNeeded = inLeft

      const effInHere =
        (grossInNeeded * (this.FEE_DEN - feeNumer)) / this.FEE_DEN
      const feeHere = grossInNeeded - effInHere

      const outFromEff = swapForY
        ? (effInHere * yPerX_1e18) / this.ONE
        : (effInHere * this.ONE) / yPerX_1e18

      const realizedOut = outFromEff < outHere ? outFromEff : outHere

      // Tally
      inLeft -= grossInNeeded
      outTotal += realizedOut
      feeTotal += feeHere

      if (realizedOut === availOut) {
        const nextId = !swapForY ? bin.nextForY : bin.nextForX
        if (nextId === id || nextId === 0 || nextId === this.MAX_ID) break
        id = nextId
      }
    }

    return { amountInLeft: inLeft, amountOut: outTotal, fee: feeTotal }
  }

  getSwapIn(
    amountOut: bigint,
    swapForY: boolean,
  ): { amountOutLeft: bigint; amountIn: bigint; fee: bigint } {
    if (amountOut <= 0n) return { amountOutLeft: 0n, amountIn: 0n, fee: 0n }

    let id = this.activeId
    let outLeft = amountOut
    let inTotal = 0n
    let feeTotal = 0n
    const feeNumer = this.feeNumer()

    while (outLeft > 0n) {
      const bin = this.getBinOrThrow(id, swapForY)
      if (!bin) break

      const yPerX_1e18 = (bin.priceQ128x128 * this.ONE) / this.Q128
      if (yPerX_1e18 <= 0n) break

      // Available output in this bin
      const availOut = swapForY ? bin.reserveY : bin.reserveX
      if (availOut === 0n) {
        const nextId = swapForY ? bin.nextForY : bin.nextForX
        if (nextId === id || nextId === 0 || nextId === this.MAX_ID) break
        id = nextId
        continue
      }

      const outHere = outLeft < availOut ? outLeft : availOut
      const inEffNeeded = swapForY
        ? (outHere * this.ONE + yPerX_1e18 - 1n) / yPerX_1e18
        : (outHere * yPerX_1e18 + this.ONE - 1n) / this.ONE

      let grossInNeeded =
        (inEffNeeded * this.FEE_DEN + (this.FEE_DEN - feeNumer) - 1n) /
        (this.FEE_DEN - feeNumer)

      let effInHere = (grossInNeeded * (this.FEE_DEN - feeNumer)) / this.FEE_DEN
      let outFromEff = swapForY
        ? (effInHere * yPerX_1e18) / this.ONE
        : (effInHere * this.ONE) / yPerX_1e18

      while (outFromEff < outHere) {
        grossInNeeded += 1n
        effInHere = (grossInNeeded * (this.FEE_DEN - feeNumer)) / this.FEE_DEN
        outFromEff = swapForY
          ? (effInHere * yPerX_1e18) / this.ONE
          : (effInHere * this.ONE) / yPerX_1e18
      }

      const feeHere = grossInNeeded - effInHere

      inTotal += grossInNeeded
      feeTotal += feeHere
      outLeft -= outHere

      // If we drained the bin’s out liquidity, advance; else we’re done (outLeft==0)
      if (outHere === availOut) {
        const nextId = !swapForY ? bin.nextForY : bin.nextForX
        if (nextId === id || nextId === 0 || nextId === this.MAX_ID) break
        id = nextId
      }
    }

    return { amountOutLeft: outLeft, amountIn: inTotal, fee: feeTotal }
  }

  calcCurrentPriceWithoutFee() {
    return 0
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
