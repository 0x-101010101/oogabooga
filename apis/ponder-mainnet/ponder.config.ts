import { z } from '@oogabooga/core/zod'
import { getConfig } from '@oogabooga/ponder/config/mainnet'
import { http } from 'viem'

const { PONDER_RPC_URL_80094, PONDER_RPC_API_KEY_80094 } = z
  .object({
    PONDER_RPC_URL_80094: z.string().url().optional(),
    PONDER_RPC_API_KEY_80094: z.string().nonempty().optional(),
  })
  .parse(process.env)

export default getConfig({
  beraRPC: http(PONDER_RPC_URL_80094, {
    fetchOptions: {
      headers: {
        Authorization: `Bearer ${PONDER_RPC_API_KEY_80094}`,
      },
    },
  }),
})
