// What port to listen
import { getEnvOrThrow } from '@oogabooga/utils'

export const PORT = getEnvOrThrow('PORT', 82)
export const SENTRY_DSN = getEnvOrThrow<string>('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow<string>('SENTRY_ENVIRONMENT')
