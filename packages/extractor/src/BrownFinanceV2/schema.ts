import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'

export const BrownFiV2PriceDataSchema = z.object({
  price0: zBigInt,
  price1: zBigInt,
  updateData: zHex,
})

export type BrownFiV2PriceData = z.infer<typeof BrownFiV2PriceDataSchema>
