import z from 'zod'

/**
 * Parses any value to bigInt
 * https://github.com/colinhacks/zod/discussions/1897
 */
export const zBigInt = z
  .any()
  .transform((value) => {
    try {
      return BigInt(value)
    } catch (_err) {
      return value
    }
  })
  .pipe(z.bigint())
