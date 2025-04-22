import { t } from '@oogabooga/core/elysia'

export const querySchema = t.Object({
  stateId: t.Optional(t.Number()),
})
