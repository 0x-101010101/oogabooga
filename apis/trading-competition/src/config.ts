import {
  getEnvVarsWithBase,
  globalConfigs,
  zEVMPrivateKey,
  zPort,
} from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { parseEther } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  NODE_ENV,
  RPC_URL,
  TWITTER_TOKEN,
  SIGNER_PRIVATE_KEY,
  OAUTH_CONSUMER_KEY,
  OAUTH_CONSUMER_SECRET,
} = getEnvVarsWithBase({
  PORT: zPort(91),
  SIGNER_PRIVATE_KEY: zEVMPrivateKey,
  TWITTER_TOKEN: z.string(),
  RPC_URL: z.string().url(),
  OAUTH_CONSUMER_KEY: z.string(),
  OAUTH_CONSUMER_SECRET: z.string(),
})

export const IS_PROD = NODE_ENV === 'production'

export const PLAYER_STARTING_VALUE = parseEther('1')

export const signerAccount = privateKeyToAccount(SIGNER_PRIVATE_KEY)

export const CONTRACT_DOMAIN =
  globalConfigs[NODE_ENV].tradingCompetitionContractDomain
