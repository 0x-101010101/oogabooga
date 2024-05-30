import { zValidator } from '@hono/zod-validator'
import { Address as zAddress } from 'abitype/zod'
import { Hono } from 'hono'
import type { Hex } from 'viem'
import { z } from 'zod'
import { submitGaslessTransaction } from '~/services/gasless-tx.ts'

const relay = new Hono()

relay.post(
  '/',
  zValidator(
    'json',
    z.object({
      to: zAddress,
      from: zAddress,
      data: z.string().transform((v) => v as Hex),
      signature: z.string().transform((v) => v as Hex),
      gas: z.string(),
      deadline: z.number(),
      value: z.string(),
    }),
  ),
  async (c) => {
    const txPayload = c.req.valid('json')
    const txHash = await submitGaslessTransaction({
      ...txPayload,
      value: BigInt(txPayload.value),
      gas: BigInt(txPayload.gas),
    })

    return c.json({ txHash })
  },
)

export default relay
