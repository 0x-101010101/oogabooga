export abstract class BigIntMath {
  static max = (...args: bigint[]) => args.reduce((m, e) => (e > m ? e : m))
  static min = (...args: bigint[]) => args.reduce((m, e) => (e < m ? e : m))
}
