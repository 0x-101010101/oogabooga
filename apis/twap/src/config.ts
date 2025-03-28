import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import {} from 'viem'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL_MAINNET,
  BRAHMA_API_KEY,
  BRAHMA_REGISTRY_ID,
  CHAIN_ID,
} = getEnvVarsWithBase({
  PORT: zPort(88),
  CHAIN_ID: z.string(),
  RPC_URL_MAINNET: z.string().url(),
  BRAHMA_API_KEY: z.string(),
  BRAHMA_REGISTRY_ID: z.string(),
})

export const BRAHMA_BASE_URL = 'https://dev.console.fi/v1/vendor/'
