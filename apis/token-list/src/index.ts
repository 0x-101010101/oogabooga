import { logger } from '@oogabooga/utils'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init('token-list', CHAIN_ID, SENTRY_DSN, SENTRY_ENVIRONMENT)

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import tokens from './handlers/tokens'

const app = new Hono()

app.use(secureHeaders())
app.use(cors())

app.get('/health', (c) => c.text('OK', 200))

app.route('/', tokens)

logger.info(`Token List app listening on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
