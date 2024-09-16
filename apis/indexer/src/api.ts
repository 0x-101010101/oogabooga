import { Elysia } from '@oogabooga/utils'
import { STATS_CACHE_INTERVALS } from './config'
import { getAPY } from './service/apy'
import { getStats } from './service/stats'

export const index = new Elysia()
  .get('/stats', async ({ set }) => {
    set.headers['cache-control'] = `public, max-age=${STATS_CACHE_INTERVALS}`
    const stats = await getStats()

    return stats
  })
  .get('/apy', async ({ set }) => {
    set.headers['cache-control'] = `public, max-age=${STATS_CACHE_INTERVALS}`

    const apy = await getAPY()
    return { apy }
  })
