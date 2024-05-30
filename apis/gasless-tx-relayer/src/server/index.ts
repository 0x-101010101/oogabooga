import { Hono } from 'hono'
import { cors } from 'hono/cors'
import relay from '~/server/relay.ts'

const app = new Hono()

app.get('/health', (c) => c.text('', 200))

app.use('/api/*', cors())

app.route('/api/relay', relay)

export default app
