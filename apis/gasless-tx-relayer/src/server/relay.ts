import { zValidator } from '@hono/zod-validator'
import {
  isExecuteWithPermit,
  logger,
  relayPayloadSchema,
} from '@oogabooga/utils'
import { Hono } from 'hono'
import { InvalidSignature } from '~/error/InvalidSignature.ts'
import {
  submitGaslessTransaction,
  submitGaslessTransactionWithPermit,
} from '~/services/gasless-tx.ts'

const relay = new Hono()

relay.post('/', zValidator('json', relayPayloadSchema), async (c) => {
  const relayPayload = c.req.valid('json')

  try {
    const txHash = isExecuteWithPermit(relayPayload)
      ? await submitGaslessTransactionWithPermit(relayPayload)
      : await submitGaslessTransaction(relayPayload.gaslessRequest)

    return c.json({ txHash })
  } catch (e) {
    if (e instanceof InvalidSignature) {
      return c.text(e.message, 422)
    }

    logger.error('Error while executing transaction', e)
    return c.text('Unexpected error occurred', 500)
  }
})

export default relay
