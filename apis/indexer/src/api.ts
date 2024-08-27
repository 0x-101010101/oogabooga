import { type LoggerProvider, createElysiaCore, t } from '@oogabooga/utils'
import { SYNC_INTERVAL, defaultSyncConfig } from './config.ts'
import { resetSyncStats, runSync, stats } from './service/stats.ts'

export const initServer = ({
  port,
  logger,
}: { port: number; logger: LoggerProvider }) =>
  createElysiaCore({
    port,
    logger,
  })
    .get('/stats', async ({ set }) => {
      set.headers['cache-control'] = `public, max-age=${SYNC_INTERVAL}`

      const { totalVolume, uniqueUsers, integrations } = stats
      return {
        totalVolume,
        integrations,
        uniqueUsers: uniqueUsers.size,
      }
    })
    .post(
      '/stats/trigger',
      async (c) => {
        const { reset } = c.body

        if (reset) {
          resetSyncStats()
        }

        await runSync(defaultSyncConfig)

        return { message: 'Stats job finished' }
      },
      { body: t.Object({ reset: t.Optional(t.Boolean({ default: false })) }) },
    )
