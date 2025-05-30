import { z } from 'zod'

const PriceSchema = z.object({
  price: z.union([z.string(), z.number()]),
  conf: z.optional(z.string()),
  expo: z.optional(z.number()),
  publish_time: z.union([z.number(), z.number()]),
})

const AssetSchema = z.object({
  id: z.string(),
  price: PriceSchema,
})

const BinarySchema = z.object({
  encoding: z.string(),
  data: z.array(z.string()),
})

export const PriceResSchema = z.object({
  binary: BinarySchema,
  parsed: z.array(AssetSchema),
})
