import { t } from 'elysia'

export const tAddress = (stringOptions?: {
  description?: string
  default?: string
  examples?: string[]
}) =>
  t.TemplateLiteral('0x${string}', {
    description: 'EVM Address',
    examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
    ...stringOptions,
  })
