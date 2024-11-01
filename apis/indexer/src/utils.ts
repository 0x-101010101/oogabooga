import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'

export function getEnv<T = string, U = T>(
  key: string,
  defaultValue?: U,
): U | T {
  const value = process.env[key]
  if (value !== undefined) {
    return value as T
  }
  if (defaultValue !== undefined) {
    return defaultValue
  }
  throw new Error(`${key} not set`)
}

export const combinedEventsSchema = z.array(
  z.object({
    sender: zAddress,
    amountOut: z.bigint(),
    inputAmount: z.bigint(),
    outputToken: zAddress,
    inputToken: zAddress,
    txHash: z.string(),
    blockNumber: z.string(),
    timestamp: z.string(),
  }),
)
