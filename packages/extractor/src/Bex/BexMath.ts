import invariant from 'tiny-invariant'

// Q64.64 fixed-point math
class Q64Math {
  static readonly Q128 = 2n ** 128n
  static readonly MAX = Q64Math.Q128 - 1n

  static mul(x: bigint, y: bigint): bigint {
    return (x * y) >> 64n
  }

  static div(x: bigint, y: bigint): bigint {
    return (x << 64n) / y
  }

  static recip(x: bigint): bigint {
    const div = Q64Math.Q128 / x
    invariant(div <= Q64Math.MAX)
    return div
  }
}

export class CrocSwapMath {
  static quoteReserves(liquidity: bigint, price: bigint): bigint {
    return Q64Math.div(liquidity, price)
  }

  static baseReserves(liquidity: bigint, price: bigint): bigint {
    return Q64Math.mul(liquidity, price)
  }
}
