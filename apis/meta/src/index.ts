import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { IS_DEV, PORT } from './config'
import {
  aggregatorsHandler,
  compareHandler,
  compareHistoryHandler,
  quoteStreamHandler,
  swapHandler,
} from './handlers'

const app = createElysiaCore({
  logger,
  prefix: '/meta',
  swaggerOptions: {
    documentation: {
      tags: [
        {
          name: 'OOGA BOOGA Meta Aggregator',
          description: 'Meta API',
        },
      ],
      info: {
        title: 'Meta API',
        version: '1.0.0',
      },
    },
  },
})
  .use(swapHandler)
  .use(aggregatorsHandler)
  .use(quoteStreamHandler)

// Only include compare handlers in development mode
if (IS_DEV) {
  app.use(compareHandler).use(compareHistoryHandler)
}

export type App = typeof app

logger.info(`Meta API started on port ${PORT}`)

app.listen(PORT)

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
