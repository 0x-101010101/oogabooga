import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { SYNC_INTERVAL, defaultSyncConfig } from './config.ts'
import { resetSyncStats, runSync, stats } from './service/stats.ts'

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

app.post('/stats/trigger', async (c) => {
  const { reset } = await c.req.json()

  if (reset) {
    resetSyncStats()
  }
  await runSync(defaultSyncConfig)

  return c.json({
    message: 'Stats job finished',
  })
})

app.get('/health', (c) => c.json({ status: 'ok' }))

export default app
