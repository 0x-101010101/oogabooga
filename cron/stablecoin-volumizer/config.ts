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
  SLEEP_INTERVAL_MS,
  MAX_SLIPPAGE_PERCENTAGE,
  LOWER_BOUND_SWAP_PERCENTAGE,
} = getEnvVarsWithBase({
  ROUTER_API_URL: z.string().url(),
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  STABLE_SWAP_AMOUNT: z.coerce.bigint().default(100000n),
  VOLUMIZER_ADDRESS: zAddress,
  MAX_SLIPPAGE_PERCENTAGE: z.coerce.number().min(0).max(1).default(0.01),
  LOWER_BOUND_SWAP_PERCENTAGE: z.coerce.number().min(0).max(100).default(95),
  DESTINATION_TOKEN: zAddress,
  SLEEP_INTERVAL_MS: z.coerce.number().default(60000), // Default to 1 minute
})
