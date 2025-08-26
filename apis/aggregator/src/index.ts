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
  prefix: '/aggregator',
  swaggerOptions: {
    documentation: {
      tags: [
        {
          name: 'Aggregator',
          description: 'Aggregator API',
        },
      ],
      info: {
        title: 'Aggregator API',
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

export { app }

logger.info(`Aggregator API started on port ${PORT}`)

app.listen(PORT)

export type AggregatorAPI = typeof app

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
