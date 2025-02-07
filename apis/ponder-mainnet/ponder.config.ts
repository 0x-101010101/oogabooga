import { z } from '@oogabooga/core/zod'
import { getConfig } from '@oogabooga/ponder/config/mainnet'
import { http } from 'viem'

const { PONDER_RPC_URL_80094 } = z
  .object({
    PONDER_RPC_URL_80094: z.string().url().optional(),
  })
  .parse(process.env)

export default getConfig({
  beraRPC: http(PONDER_RPC_URL_80094),
})
