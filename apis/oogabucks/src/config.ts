import { getEnv, getEnvOrThrow } from '@oogabooga/utils'

/// What port to listen
export const PORT = getEnv<number>('PORT', 90)

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const TWITTER_TOKEN = getEnvOrThrow('TWITTER_TOKEN') as string

export const DATABASE_URL = getEnvOrThrow('DATABASE_URL')

export const PREPEND_PHRASE = 'ooga booga '
