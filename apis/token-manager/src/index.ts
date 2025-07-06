import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'

logger.init('token-list', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

import { management } from './handlers/management.js'

const app = createElysiaCore({
  logger,
  prefix: '',
  swaggerOptions: {
    documentation: {
      components: {
        securitySchemes: {
          bearer: {
            type: 'http',
            scheme: 'bearer',
          },
        },
      },
    },
  },
})
  .use(management)
  .listen(PORT)

logger.info(`Token manager API started on port ${PORT}`)

export type App = typeof app
