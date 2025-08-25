import { reliableFetch } from '@oogabooga/core'
import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  COMPARISONS_URL,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config.js'
import { routerComparisons } from './handlers'
import { createDb } from './sqlite/db.js'

logger.init(
  'router-comparisons-api',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const INTERVAL_MS = 60_000 * 60

async function runLoop(signal: AbortSignal) {
  let running = false
  while (!signal.aborted) {
    if (running) {
      await Bun.sleep(500)
      continue
    }
    running = true
    const [error, res] = await reliableFetch(
      new Request(`${COMPARISONS_URL}/add-comparisons`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal,
      }),
    )

    if (error) {
      logger.error('[Router Comparisons API]: ', error)

      if (signal.aborted) break
      running = false
      continue
    }

    if (!res.ok) {
      const msg = await res.text().catch(() => '')
      logger.error(`[RouterComparisons API]: HTTP ${res.status} ${msg}`)

      if (signal.aborted) break
      running = false
      continue
    }

    logger.info(`[[RouterComparisons API]] loop tick ok`)

    running = false
    await Bun.sleep(INTERVAL_MS)
  }
  logger.info('[[RouterComparisons API]] loop stopped')
}

const controller = new AbortController()

export const routerComparisonsApi = createElysiaCore({
  logger,
  prefix: '',
  runOnStart: async () => {
    createDb()
    void runLoop(controller.signal)
    logger.info(`[RouterComparisons API]: started on ${COMPARISONS_URL}`)
  },
})
  .use(routerComparisons)
  .listen(PORT)

routerComparisonsApi.onStop(() => {
  controller.abort()
})
