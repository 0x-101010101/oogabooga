import { z } from '@oogabooga/core/zod'
import { getConfig } from '@oogabooga/ponder/config/testnet'

const { PONDER_RPC_URL_42161, PONDER_RPC_URL_80084, PONDER_RPC_URL_80000 } = z
  .object({
    PONDER_RPC_URL_42161: z.string().url().optional(),
    PONDER_RPC_URL_80084: z.string().url().optional(),
    PONDER_RPC_URL_80000: z.string().url().optional(),
  })
  .parse(process.env)

export default getConfig({
  arbRPC: PONDER_RPC_URL_42161,
  bArtioRPC: PONDER_RPC_URL_80084,
  cArtioRPC: PONDER_RPC_URL_80000,
})
