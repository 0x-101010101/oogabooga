import { getEnvOrThrow } from '@oogabooga/core'
import { ChainId } from 'sushi'

export const PORT = getEnvOrThrow('PORT', '82')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT') as string
export const NODE_ENV = getEnvOrThrow('NODE_ENV') as string // TODO improvements on typing for NODE_ENV env var processing

export const DEFAULT_CHAIN_ID = ChainId.BERACHAIN_BARTIO.toString()
