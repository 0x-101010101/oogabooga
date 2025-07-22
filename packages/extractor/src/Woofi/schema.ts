import { z } from '@oogabooga/core/zod'

// Schema for individual pool state data
export const poolStateDataSchema = z.object({
  fee_rate: z.number(),
  max_gamma: z.number(),
  max_notional_swap: z.number(),
  cap_bal: z.number(),
  price: z.number(),
  spread: z.number(),
  coeff: z.number(),
  wo_feasible: z.boolean(),
})

// Schema for the pool states object (address -> pool state data)
export const poolStatesSchema = z.record(z.string(), poolStateDataSchema)

// Schema for the complete API response
export const woofiApiResponseSchema = z.object({
  status: z.literal('ok'),
  data: z.object({
    block_number: z.number(),
    pool_states: poolStatesSchema,
  }),
})

// Type exports
export type PoolStateData = z.infer<typeof poolStateDataSchema>
export type PoolStates = z.infer<typeof poolStatesSchema>
export type WoofiApiResponse = z.infer<typeof woofiApiResponseSchema>
