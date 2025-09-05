import { type Address, checksumAddress } from 'viem'
import { z } from 'zod'

export * as z from 'zod'

export const zAddress = z.string().transform((val, ctx) => {
  const regex = /^0x[a-fA-F0-9]{40}$/

  if (!regex.test(val)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Invalid Address ${val}`,
    })
  }

  return checksumAddress(val as Address)
})

/**
 * coerce.boolean doesnt work by default: https://github.com/colinhacks/zod/discussions/3329
 */
export const zBoolean = ({ defaultValue }: { defaultValue: boolean }) => {
  return z
    .enum(['true', 'false'])
    .default(defaultValue ? 'true' : 'false')
    .transform((x) => x === 'true')
}
