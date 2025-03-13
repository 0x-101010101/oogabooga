import { t } from '@oogabooga/core/elysia'

export const gasQuerySchema = t.Object({
  chainId: t.Number(),
})
