import { z } from '@oogabooga/core/zod'

export const querySchema = z.object({
  stateId: z.optional(z.coerce.number()),
})
