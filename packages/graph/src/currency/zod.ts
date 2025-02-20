import { z } from '@oogabooga/core/zod'
import { zeroAddress } from 'viem'
import { tags } from './Type'

export const nativeSchema = z.object({
  isNative: z.literal(true),
  name: z.string().optional(),
  symbol: z.string().optional(),
  decimals: z.number(),
  chainId: z.number(),
  tokenURI: z.string().optional(),
  address: z.literal(zeroAddress),
})

const tagSchema = z.enum(tags)

export const tokenSchema = z.object({
  isNative: z.literal(false),
  name: z.string().optional(),
  symbol: z.string().optional(),
  decimals: z.number(),
  chainId: z.number(),
  address: z.string(),
  tokenURI: z.string().optional(),
  tags: z.array(tagSchema).optional(),
})

export const amountSchema = z.object({
  amount: z.string(),
  currency: z.discriminatedUnion('isNative', [nativeSchema, tokenSchema]),
})

export type SerializedNative = z.infer<typeof nativeSchema>
export type SerializedToken = z.infer<typeof tokenSchema>
export type SerializedAmount = z.infer<typeof amountSchema>
