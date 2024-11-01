import { t } from '@oogabooga/core/elysia'

type StringOptions = Parameters<typeof t.String>[0]
export const tBigIntAmount = (options?: StringOptions) =>
  t.String({
    examples: ['1000000000000000'],
    ...options,
  })
