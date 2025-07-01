import { z } from '@oogabooga/core/zod'
import { getConfig } from '@oogabooga/ponder/config/mainnet'
import { http } from 'viem'

const { PONDER_RPC_URL_80094, PONDER_RPC_URL_999 } = z
  .object({
    PONDER_RPC_URL_80094: z.string().url().optional(),
    PONDER_RPC_URL_999: z.string().url().optional(),
  })
  .parse(process.env)

export default getConfig(http(PONDER_RPC_URL_80094), http(PONDER_RPC_URL_999))
