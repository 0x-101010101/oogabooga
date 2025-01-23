import {
  getEnvVarsWithBase,
  globalConfigs,
  zEVMPrivateKey,
  zPort,
} from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { privateKeyToAccount } from 'viem/accounts'
import { GudBeraList, SuperBeraList } from './bonus-list/lists'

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

export const signerAccount = privateKeyToAccount(SIGNER_PRIVATE_KEY)

const globalConfig = globalConfigs[NODE_ENV]

export const CONTRACT_DOMAIN = globalConfig.tradingCompetitionContractDomain

const testAddresses = [
  '0xD8bA85b492dFb47Ec74985D8328976cd7681Ce5B',
  '0x4b741204257ED68A7E0a8542eC1eA1Ac1Db829d7',
]

export const STARTING_BALANCE = {
  Default: {
    amount: globalConfig.tradingCompetitionStartingBalance['Default'],
  },
  GudBera: {
    amount: globalConfig.tradingCompetitionStartingBalance['GudBera'],
    addresses: [...GudBeraList, ...(IS_PROD ? [] : testAddresses)],
  },
  SuperBera: {
    amount: globalConfig.tradingCompetitionStartingBalance['SuperBera'],
    addresses: [...SuperBeraList, ...(IS_PROD ? [] : testAddresses)],
  },
} as const
