import { getEnvVarsWithBase, zEVMPrivateKey } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'
export const {
  ROUTER_API_URL,
  PRIVATE_KEY,
  RPC_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  VOLUMIZER_ADDRESS,
  DESTINATION_TOKEN,
  STABLE_SWAP_AMOUNT,
  MAX_DIFFERENCE,
  SLEEP_INTERVAL_MS,
} = getEnvVarsWithBase({
  ROUTER_API_URL: z.string().url(),
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  STABLE_SWAP_AMOUNT: z.coerce.bigint().default(100000n),
  VOLUMIZER_ADDRESS: zAddress,
  DESTINATION_TOKEN: zAddress,
  MAX_DIFFERENCE: z.coerce.bigint().default(10000n),
  SLEEP_INTERVAL_MS: z.coerce.number().default(60000), // Default to 1 minute
})

export const PRICE_IMPACT_THRESHOLD = -0.02
export const MAX_SLIPPAGE = 0.01
