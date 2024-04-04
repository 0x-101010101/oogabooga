import { Hono } from 'hono'
import { prettyJSON } from 'hono/pretty-json'

import { PORT } from '~/config'
import { extractor } from '~/extractor'
import approve from '~/handlers/approve'
import swap from '~/handlers/swap'

const app = new Hono()

extractor.start()

// Middleware
app.use(prettyJSON())

app.route('', swap)
app.route('approve/', approve)

app.get('/health', (c) =>
  extractor.ready
    ? c.json({ status: 'ok' })
    : c.json({ status: 'not ready' }, 503),
)

console.log(`Server is running on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
