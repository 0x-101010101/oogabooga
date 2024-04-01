import { Hono } from 'hono'
import { prettyJSON } from 'hono/pretty-json'

import { PORT } from './config'
import { client } from './extractor'
import swap from './handlers/swap'

const app = new Hono()

client.start()

// Middleware
app.use(prettyJSON())

app.route('/', swap)

export default {
  port: PORT,
  fetch: app.fetch,
}
