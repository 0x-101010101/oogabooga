import { z } from '@oogabooga/core/zod'

const SourceSchema = z.record(z.string(), z.number())

const RedstonePriceDataSchema = z.object({
  symbol: z.string(),
  value: z.number(),
  source: SourceSchema,
  timestamp: z.number(),
  providerPublicKey: z.string().optional(),
  permawebTx: z.string().optional(),
  version: z.string().optional(),
})

// Schema for single symbol response (array format)
export const RedstonePriceResSchema = z.array(RedstonePriceDataSchema)

// Schema for multiple symbols response (object format with symbol keys)
export const RedstoneMultiPriceResSchema = z.record(
  z.string(), // symbol
  RedstonePriceDataSchema, // price data
)

export type RedstonePriceRes = z.infer<typeof RedstonePriceResSchema>

export type RedstoneMultiPriceRes = z.infer<typeof RedstoneMultiPriceResSchema>
