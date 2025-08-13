export abstract class BigIntMath {
  static max = (...args: bigint[]) => args.reduce((m, e) => (e > m ? e : m))
  static min = (...args: bigint[]) => args.reduce((m, e) => (e < m ? e : m))
  static abs = (value: bigint) => (value < 0n ? -value : value)
  static clamp = (x: bigint, lower: bigint, upper: bigint) => {
    let res = x
    if (x < lower) res = lower
    if (x > upper) res = upper
    return res
  }
  static sum = (values: bigint[]) => values.reduce((acc, val) => acc + val, 0n)
}
