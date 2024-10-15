import type { Address } from 'viem'
import {
  PoolType,
  RPool,
  type RToken,
  TYPICAL_MINIMAL_LIQUIDITY,
  TYPICAL_SWAP_GAS_COST,
} from './RPool.js'

const BASE_GAS_CONSUMPTION = 70_000 // todo needs adjustment

const two96 = BigInt(2 ** 96)

export class MarginalPool extends RPool {
  liquidity: bigint
  sqrtPriceX96: bigint

  /// @param address The address of the pool
  /// @param token0 The first token of the pool
  /// @param token1 The secons token of the pool
  /// @param fee Pool's fee in fractions of 1. fee=0.003 means 0.3%
  /// @param reserve0 Pool's reserve of token0 - await token0.balanceOf(pool.address)
  /// @param reserve1 Pool's reserve of token1 - await token1.balanceOf(pool.address)
  /// @param liquidity Current pool liquidity - await pool.liquidity()
  /// @param sqrtPriceX96 Square root of the current pool price multiplied 2^96 - (await pool.slot0())[0]
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    liquidity: bigint,
    sqrtPriceX96: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      fee,
      reserve0,
      reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      TYPICAL_SWAP_GAS_COST,
    )
    if (address !== undefined) {
      this.liquidity = liquidity
      this.sqrtPriceX96 = sqrtPriceX96
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
      this.sqrtPriceX96 = undefined as unknown as bigint
    }
  }

  updateState(
    reserve0: bigint,
    reserve1: bigint,
    liquidity: bigint,
    sqrtPriceX96: bigint,
  ) {
    this.updateReserves(reserve0, reserve1)
    this.liquidity = liquidity
    this.sqrtPriceX96 = sqrtPriceX96
  }

  override poolType(): PoolType {
    return PoolType.Marginal
  }

  sqrtPriceX96NextSwap(
    amountIn: bigint,
    direction: boolean,
    outByIn: boolean,
  ): bigint {
    let nextX96: bigint
    const reserve0 = (this.liquidity * two96) / this.sqrtPriceX96
    if (outByIn) {
      if (direction) {
        // 0 is known
        // sqrt(P') = sqrt(P) - (del x * sqrt(P)) / (L / sqrt(P) + del x)

        const prod = (amountIn * this.sqrtPriceX96) / (reserve0 + amountIn)
        nextX96 = this.sqrtPriceX96 - prod
      } else {
        // 1 is known
        // sqrt(P') = sqrt(P) + del y / L
        const prod = (amountIn * two96) / this.liquidity
        nextX96 = this.sqrtPriceX96 + prod
      }
    } else {
      if (direction) {
        // 1 is known
        // sqrt(P') = sqrt(P) + del y / L
        const prod = (amountIn * two96) / this.liquidity
        nextX96 = this.sqrtPriceX96 - prod
      } else {
        // 0 is known
        // sqrt(P') = sqrt(P) - (del x * sqrt(P)) / (L / sqrt(P) + del x)
        const prod = (amountIn * this.sqrtPriceX96) / (reserve0 - amountIn)
        nextX96 = this.sqrtPriceX96 + prod
      }
    }

    return nextX96
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
    _throwIfOutOfLiquidity = true,
  ): { out: number; gasSpent: number } {
    const input = amountIn * (1 - this.fee)
    const liquidity = this.liquidity
    const sqrtPriceX96 = this.sqrtPriceX96
    const sqrtPriceX96Next = this.sqrtPriceX96NextSwap(
      BigInt(input),
      direction,
      true,
    )

    let out: bigint

    if (direction) {
      out = (liquidity * (sqrtPriceX96 - sqrtPriceX96Next)) / two96
    } else {
      out =
        (liquidity * two96) / sqrtPriceX96Next -
        (liquidity * two96) / sqrtPriceX96
    }

    return {
      out: Number.parseInt((out < 0n ? -out : out).toString()),
      gasSpent: BASE_GAS_CONSUMPTION,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const amountInRounded =
      Math.floor(amountIn * (1 - this.fee)) / (1 - this.fee)
    return Math.floor(this.calcOutByIn(amountInRounded, direction, false).out)
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const liquidity = this.liquidity
    const sqrtPriceX96 = this.sqrtPriceX96

    const sqrtPriceX96Next = this.sqrtPriceX96NextSwap(
      BigInt(amountOut),
      direction,
      false,
    )

    let inputDelta: bigint

    if (direction) {
      inputDelta =
        (liquidity * two96) / sqrtPriceX96Next -
        (liquidity * two96) / sqrtPriceX96
    } else {
      inputDelta = (liquidity * (sqrtPriceX96 - sqrtPriceX96Next)) / two96
    }

    const inp = Math.round(
      Number.parseInt(inputDelta.toString()) / (1 - this.fee),
    )

    return {
      inp,
      gasSpent: BASE_GAS_CONSUMPTION,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const currentPrice =
      Number.parseInt(this.sqrtPriceX96.toString()) /
      Number.parseInt(two96.toString())
    const p = currentPrice * currentPrice

    return direction ? p : 1 / p
  }
}
