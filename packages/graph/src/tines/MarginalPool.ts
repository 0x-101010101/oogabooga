import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { RPool, type RToken, TYPICAL_MINIMAL_LIQUIDITY } from './RPool.js'
import { PoolType } from './types'

const BASE_GAS_CONSUMPTION = 70_000 // todo needs adjustment

const two96 = BigInt(2 ** 96)

export class MarginalRPool extends RPool {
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
    liquidity: bigint,
    sqrtPriceX96: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      0.001, // Fixed
      // Due to serializer the liquidity and sqrtPriceX96 are undefined for a moment
      MarginalRPool.calcReserve0(liquidity ?? 0n, sqrtPriceX96 ?? 0n),
      // Due to serializer the liquidity and sqrtPriceX96 are undefined for a moment
      MarginalRPool.calcReserve1(liquidity ?? 0n, sqrtPriceX96 ?? 0n),
      TYPICAL_MINIMAL_LIQUIDITY,
      75_000,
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

  private static calcReserve0(liquidity: bigint, sqrtPriceX96: bigint) {
    if (sqrtPriceX96 === 0n) {
      return 0n
    }
    return (liquidity * two96) / sqrtPriceX96
  }

  private static calcReserve1(liquidity: bigint, sqrtPriceX96: bigint) {
    return (liquidity * sqrtPriceX96) / two96
  }

  updateState(liquidity: bigint, sqrtPriceX96: bigint) {
    this.liquidity = liquidity
    this.sqrtPriceX96 = sqrtPriceX96
    // TODO: Update this
    this.updateReserves(
      MarginalRPool.calcReserve0(liquidity, sqrtPriceX96),
      MarginalRPool.calcReserve1(liquidity, sqrtPriceX96),
    )
  }

  override poolType(): PoolType {
    return PoolType.Classic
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
    invariant(
      Number.isInteger(Math.round(amountIn * (1 - this.fee))),
      `Marginal: amountIn is not an integer${amountIn} ${Math.round(amountIn * (1 - this.fee))}`,
    )
    const input = BigInt(Math.round(amountIn * (1 - this.fee)))
    const liquidity = this.liquidity
    const sqrtPriceX96 = this.sqrtPriceX96
    const sqrtPriceX96Next = this.sqrtPriceX96NextSwap(input, direction, true)

    let out: bigint

    if (direction) {
      out = (liquidity * (sqrtPriceX96 - sqrtPriceX96Next)) / two96
    } else {
      out =
        (liquidity * two96) / sqrtPriceX96Next -
        (liquidity * two96) / sqrtPriceX96
    }

    return {
      out: Number(out < 0n ? -out : out),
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
      BigInt(Math.round(amountOut)),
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

    const inp = Math.round(Number(inputDelta) / (1 - this.fee))

    return {
      inp,
      gasSpent: BASE_GAS_CONSUMPTION,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const currentPrice = Number(this.sqrtPriceX96) / Number(two96)
    const p = currentPrice ** 2

    return direction ? p : 1 / p
  }
}
