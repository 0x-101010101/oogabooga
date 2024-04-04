import { Hono } from 'hono'
import { prettyJSON } from 'hono/pretty-json'

import { PORT } from './config'
import { client } from './extractor'
import swap from './handlers/swap'

const app = new Hono()

client.start()

// Middleware
app.use(prettyJSON())

app.route('', swap)
app.get('/health', (c) =>
  client.ready
    ? c.json({ status: 'ok' })
    : c.json({ status: 'not ready' }, 503),
)

console.log(`Server is running on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
