import { z } from 'zod'

export * as z from 'zod'

import { Address } from 'abitype/zod'

export const zAddress = Address

/**
 * coerce.boolean doesnt work by default: https://github.com/colinhacks/zod/discussions/3329
 */
export const zBoolean = ({ defaultValue }: { defaultValue: boolean }) => {
  return z
    .enum(['true', 'false'])
    .default(defaultValue ? 'true' : 'false')
    .transform((x) => x === 'true')
}
