import { BigIntMath } from '@oogabooga/core'

export function applyGasMargin(
  gas: bigint,
  margin: bigint,
  cap: bigint,
): bigint {
  return BigIntMath.min(gas + (gas * margin) / 100n, cap)
}
