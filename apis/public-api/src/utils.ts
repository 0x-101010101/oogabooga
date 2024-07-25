import { t } from 'elysia'
import { getAddress } from 'viem'

export const tAddress = (stringOptions?: {
  description?: string
  default?: string
  examples?: string[]
}) =>
  t
    .Transform(
      t.String({
        description: 'EVM Address',
        examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
        ...stringOptions,
      }),
    )
    .Decode((v) => v && getAddress(v))
    .Encode((v) => v.toString())
