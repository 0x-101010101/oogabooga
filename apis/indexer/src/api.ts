import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { SYNC_INTERVAL } from './config.ts'
import { stats } from './service/stats.ts'
const app = new Hono()

app.use(secureHeaders())

app.use(
  '*',
  cors({
    origin: (origin) => origin,
    credentials: true,
  }),
)

app.get('/stats', async (c) => {
  c.res.headers.append('Cache-Control', `public, max-age=${SYNC_INTERVAL}`)
  const { totalVolume, uniqueUsers, integrations } = stats
  return c.json({
    totalVolume,
    integrations,
    uniqueUsers: uniqueUsers.size,
  })
})

app.get('/health', (c) => c.json({ status: 'ok' }))

export default app
