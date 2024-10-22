import { getEnv, getEnvOrThrow } from '@oogabooga/utils'
import type { Address, Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { arbitrum, arbitrumSepolia } from 'viem/chains'

/// What port to listen
export const PORT = getEnv<number>('PORT', 91)

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const TWITTER_TOKEN = getEnvOrThrow('TWITTER_TOKEN') as string

export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')

export const PREPEND_PHRASE = 'ooga booga '

export const IS_PROD = getEnvOrThrow('NODE_ENV') === 'production'

export const SIGNER_PRIVATE_KEY = getEnvOrThrow('SIGNER_PRIVATE_KEY') as Hex

export const signerAccount = privateKeyToAccount(SIGNER_PRIVATE_KEY)

export const MAX_API_KEY_USAGE = 50

// OogaBuck Distributer Contract
export const CONTRACT_DOMAIN: {
  chainId: number
  contract: Address
} = IS_PROD
  ? {
      chainId: arbitrum.id,
      // TODO: update production values
      contract: '0x2e234DAe75C793f67A35089C9d99245E1C58470b',
    }
  : {
      chainId: arbitrumSepolia.id, // Arbitrum Sepolia
      contract: '0x6a9f2bb576f58155908e73b459509b3c0d93fff2',
    }
