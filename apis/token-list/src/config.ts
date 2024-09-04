import { getEnvOrThrow } from '@oogabooga/utils'

export const PORT = getEnvOrThrow('PORT', '82')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT') as string
export const NODE_ENV = getEnvOrThrow('NODE_ENV') as string // TODO improvements on typing for NODE_ENV env var processing
