export abstract class BigIntMath {
  static max = (...args: bigint[]) => args.reduce((m, e) => (e > m ? e : m))
  static min = (...args: bigint[]) => args.reduce((m, e) => (e < m ? e : m))
  static abs = (value: bigint) => (value < 0n ? -value : value)
}

export function isApproximatelyEqual(
  actualValue: bigint | number,
  expectedValue: bigint | number,
  error: number,
) {
  const expectedOutput = Number(expectedValue)

  const minAllowed = Number(expectedOutput) * (1 - error)
  const maxAllowed = Number(expectedOutput) * (1 + error)

  return Number(actualValue) <= maxAllowed && Number(actualValue) >= minAllowed
}
