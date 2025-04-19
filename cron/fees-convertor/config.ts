import {
  getEnvVarsWithBase,
  isConfigManagerSupportedChainId,
  zEVMPrivateKey,
} from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'

export const {
  ROUTER_API_URL,
  TOKEN_LIST_API_URL,
  PRIVATE_KEY,
  RPC_URL,
  PONDER_DATABASE_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  ONLY_STABLE,
  CHAIN_ID,
} = getEnvVarsWithBase({
  ROUTER_API_URL: z.string().url(),
  TOKEN_LIST_API_URL: z.string().url(),
  PRIVATE_KEY: zEVMPrivateKey,
  RPC_URL: z.string().url(),
  PONDER_DATABASE_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  ONLY_STABLE: zBoolean({ defaultValue: false }),
  CHAIN_ID: z.coerce.number().refine(isConfigManagerSupportedChainId),
})

export const MINIMUM_VALUE_FOR_TOKEN_EXCHANGE = 0.5
export const MAXIMUM_VALUE_FOR_TOKEN_EXCHANGE = 500
export const PRICE_IMPACT_THRESHOLD = -0.01
export const OOGA_PERCENTAGE_SPLIT = 30n
export const STABLE_PERCENTAGE_SPLIT = 100n - OOGA_PERCENTAGE_SPLIT
export const MAX_SLIPPAGE = 0.01
if (NODE_ENV !== 'production') {
  throw new Error('Fee conversion can only run for production')
}
