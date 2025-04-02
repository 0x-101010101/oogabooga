import { getEnv, getEnvOrThrow } from '@oogabooga/core'

/// What port to listen
export const PORT = getEnv<number>('PORT', 90)

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string

export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')
export const CORE_DATABASE_URL = getEnvOrThrow('CORE_DATABASE_URL')
