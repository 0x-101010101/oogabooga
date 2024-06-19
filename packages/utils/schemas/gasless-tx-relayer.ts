import { Address as zAddress } from 'abitype/zod'
import { z } from 'zod'
import { parseHex } from './utils'

export const gaslessRequestPayloadSchema = z.object({
  from: zAddress,
  deadline: z.number(),
  recipient: zAddress,
  tokenIn: zAddress,
  amountIn: z.string().transform(BigInt),
  tokenOut: zAddress,
  amountOutMin: z.string().transform(BigInt),
  route: z.string().transform(parseHex),
  nonce: z.string().transform(BigInt),
  domain: z.object({
    name: z.string(),
    version: z.string(),
    chainId: z.number(),
    verifyingContract: z.string().transform(parseHex),
  }),
  v: z.number().positive().max(255),
  r: z.string().length(66).transform(parseHex),
  s: z.string().length(66).transform(parseHex),
})

export const permitPayloadSchema = z.object({
  permit: z.object({
    v: z.number().positive().max(255),
    r: z.string().length(66).transform(parseHex),
    s: z.string().length(66).transform(parseHex),
  }),
  domain: z.object({
    name: z.string(),
    chainId: z.number(),
    verifyingContract: z.string().transform(parseHex),
    version: z.string(),
  }),
  message: z.object({
    owner: z.string().transform(parseHex),
    spender: z.string().transform(parseHex),
    value: z.string().transform(BigInt),
    nonce: z.string().transform(BigInt),
    deadline: z.string().transform(BigInt),
  }),
})

export const relayPayloadSchema = z.object({
  gaslessRequest: gaslessRequestPayloadSchema,
  permit: permitPayloadSchema.optional(),
})
