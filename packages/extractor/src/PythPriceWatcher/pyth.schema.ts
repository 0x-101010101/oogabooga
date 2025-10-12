import { z } from '@oogabooga/core/zod'

const PriceSchema = z.object({
  price: z.coerce.bigint(),
  conf: z.string(),
  expo: z.coerce.number(),
  publish_time: z.number(),
})

const EmaPriceSchema = z.object({
  price: z.coerce.bigint(),
  conf: z.string(),
  expo: z.coerce.number(),
  publish_time: z.number(),
})

const MetadataSchema = z.object({
  slot: z.number(),
  proof_available_time: z.number(),
  prev_publish_time: z.number(),
})

const AssetSchema = z.object({
  id: z.string(),
  price: PriceSchema,
  ema_price: EmaPriceSchema,
  metadata: MetadataSchema,
})

const BinarySchema = z.object({
  encoding: z.string(),
  data: z.array(z.string()),
})

export const PriceResSchema = z.object({
  binary: BinarySchema,
  parsed: z.array(AssetSchema),
})
