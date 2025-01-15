import { getEnv, getEnvOrThrow } from '@oogabooga/core'
import { type Address, type Hex, parseEther } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { berachainTestnetbArtio } from 'viem/chains'

/// What port to listen
export const PORT = getEnv<number>('PORT', 91)

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const TWITTER_TOKEN = getEnvOrThrow('TWITTER_TOKEN') as string
export const RPC_URL = getEnvOrThrow('RPC_URL') as string
export const PLAYER_STARTING_VALUE = parseEther('1')

export const IS_PROD = getEnvOrThrow('NODE_ENV') === 'production'

const SIGNER_PRIVATE_KEY = getEnvOrThrow('SIGNER_PRIVATE_KEY') as Hex

export const signerAccount = privateKeyToAccount(SIGNER_PRIVATE_KEY)

export const CONTRACT_DOMAIN: {
  chainId: number
  contract: Address
} = IS_PROD
  ? {
      chainId: berachainTestnetbArtio.id,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    }
  : {
      chainId: berachainTestnetbArtio.id,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    }
