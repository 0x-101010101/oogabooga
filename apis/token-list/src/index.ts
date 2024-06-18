import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { PORT } from './config'
import tokens from './handlers/tokens'

const app = new Hono()

app.use(secureHeaders())
app.use(cors())

app.get('/health', (c) => c.text('OK', 200))

app.route('/', tokens)

console.log(`Token List app listening on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
