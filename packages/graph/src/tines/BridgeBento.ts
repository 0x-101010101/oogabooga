import type { Address } from 'viem'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types'

const BENTO_MINIMUM_SHARE_BALANCE = 1000 // Bento Shares
const BRIDGING_GAS_COST = 60_000 // gas points

export class BridgeBento extends RPool {
  elastic: number
  base: number
  freeLiquidity: number | undefined // Maximum number of tokens we can withdraw without harvest

  // elastic is reserve0, base is reserve1
  constructor(
    address: string,
    tokenEthereum: RToken,
    tokenBento: RToken,
    elastic: bigint,
    base: bigint,
    freeLiquidity?: bigint,
  ) {
    super(
      address as Address,
      tokenEthereum,
      tokenBento,
      0,
      elastic,
      base,
      BENTO_MINIMUM_SHARE_BALANCE,
      BRIDGING_GAS_COST,
      BRIDGING_GAS_COST,
    )
    if (address !== undefined) {
      this.elastic = Number.parseInt(elastic.toString(), 10)
      this.base = Number.parseInt(base.toString(), 10)
      this.freeLiquidity =
        freeLiquidity === undefined
          ? undefined
          : Number.parseInt(freeLiquidity.toString(), 10)
    } else {
      // for deserialization
      this.elastic = 0
      this.base = 0
    }
  }

  override uniqueID(): string {
    return `${this.address}_${this.token0.symbol}_bento_bridge`
  }

  override updateReserves(elastic: bigint, base: bigint) {
    this.reserve0 = elastic
    this.elastic = Number.parseInt(elastic.toString(), 10)
    this.reserve1 = base
    this.base = Number.parseInt(base.toString(), 10)
  }

  override poolType(): PoolType {
    return PoolType.Bridge
  }

  // direction == true -> deposit: calcs output shares by input amounts
  // direction == false -> withdraw: calcs output amounts by input shares
  calcOutByIn(
    amountIn: number,
    direction: boolean,
    throwIfOutOfLiquidity = true,
  ): { out: number; gasSpent: number } {
    let out
    if (direction === true) {
      if (this.elastic === 0) {
        out = amountIn
      } else {
        out = (amountIn * this.base) / this.elastic
      }
    } else {
      if (this.base === 0) {
        out = amountIn
      } else {
        out = (amountIn * this.elastic) / this.base
      }
      if (
        throwIfOutOfLiquidity &&
        this.freeLiquidity !== undefined &&
        out > this.freeLiquidity
      )
        throw new Error('OutOfLiquidity BridgeBento')
    }
    return {
      out,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction, false).out)
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let inp
    if (direction === true) {
      if (this.elastic === 0) {
        inp = amountOut
      } else {
        if (this.base === 0) {
          inp = Number.POSITIVE_INFINITY
        } else {
          inp = (amountOut * this.elastic) / this.base
        }
      }
    } else {
      if (this.freeLiquidity !== undefined && amountOut > this.freeLiquidity)
        inp = Number.POSITIVE_INFINITY
      else {
        if (this.base === 0) {
          inp = amountOut
        } else {
          if (this.elastic === 0) {
            inp = Number.POSITIVE_INFINITY
          } else {
            inp = (amountOut * this.base) / this.elastic
          }
        }
      }
    }
    return {
      inp,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction === true) {
      if (this.elastic === 0) {
        return 1
      } else {
        return this.base / this.elastic
      }
    } else {
      if (this.base === 0) {
        return 1
      } else {
        return this.elastic / this.base
      }
    }
  }
}
