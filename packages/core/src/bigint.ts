export abstract class BigIntMath {
  static max = (...args: bigint[]) => args.reduce((m, e) => (e > m ? e : m))
  static min = (...args: bigint[]) => args.reduce((m, e) => (e < m ? e : m))
  static abs = (value: bigint) => (value < 0n ? -value : value)
}
