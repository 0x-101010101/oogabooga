import { z } from '@oogabooga/core/zod'
import { getConfig } from '@oogabooga/ponder/config/mainnet'
import { http } from 'viem'

const {
  PONDER_RPC_URL_80094,
  PONDER_RPC_URL_999,
  PONDER_RPC_URL_3637,
  PONDER_RPC_URL_143,
} = z
  .object({
    PONDER_RPC_URL_80094: z.url().optional(),
    PONDER_RPC_URL_999: z.url().optional(),
    PONDER_RPC_URL_3637: z.url().optional(),
    PONDER_RPC_URL_143: z.url().optional(),
  })
  .parse(process.env)

export default getConfig(
  http(PONDER_RPC_URL_80094),
  http(PONDER_RPC_URL_999),
  http(PONDER_RPC_URL_3637),
  http(PONDER_RPC_URL_143),
)
