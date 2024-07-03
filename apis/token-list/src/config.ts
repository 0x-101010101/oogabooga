// What port to listen
import { getEnv } from '@oogabooga/utils'

export const PORT = getEnv('PORT', '82')
export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const CHAIN_ID = getEnv('CHAIN_ID') as string
