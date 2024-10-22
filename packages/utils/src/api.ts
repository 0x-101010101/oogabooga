import swagger from '@elysiajs/swagger'
import { TypeBoxError } from '@sinclair/typebox'
import Elysia, { t } from 'elysia'
import { helmet } from 'elysia-helmet'
import type { LoggerProvider } from '../logger'

type SwaggerOptions = Parameters<typeof swagger>[0]

// Re-export Elysia and t that are used throughout the application
export { Elysia, t }

export function createElysiaCore<T extends string>({
  port,
  isHealthy,
  swaggerOptions,
  prefix,
  logger,
}: {
  port: number | string
  isHealthy?: () => boolean
  swaggerOptions?: SwaggerOptions
  logger: LoggerProvider
  prefix: T
}) {
  logger.info(`Server is running on port ${port}`)
  return (
    new Elysia({ prefix })
      // Global error handler
      .onError(({ error, set, code }) => {
        switch (code) {
          case 'VALIDATION': {
            return error.message
          }
          case 'INTERNAL_SERVER_ERROR': {
            logger.error('Internal server error', error)
            set.status = 500
            return 'Internal server error'
          }
          case 'NOT_FOUND': {
            set.status = 404
            return 'Path not found'
          }
          case 'UNKNOWN': {
            // Tackling the bug related to: https://github.com/elysiajs/elysia/issues/792
            if (error instanceof TypeBoxError) {
              set.status = 422
              return error.message
            }
            logger.error('Unknown error on API', error)

            set.status = 500
            return 'Unknown error'
          }
          default: {
            // Add special case here for oogabuck auth.ts derive error is not caught by Elysia properly
            if (Number(error.code) === 401) {
              return error.message
            }
            logger.error('Unexpected error', error, code)
            return 'Unexpected error'
          }
        }
      })
      .get('/health', ({ error }) => {
        if (isHealthy === undefined) return 'ok'
        return isHealthy() ? 'ok' : error(503)
      })
      .use(
        // Updated this to make sure that docs are being displayed as expected
        helmet({
          contentSecurityPolicy: {
            directives: {
              defaultSrc: [`'self'`, 'unpkg.com', 'proxy.scalar.com'],
              connectSrc: [`'self'`, 'proxy.scalar.com'],
              scriptSrc: [
                `'self'`,
                `https: 'unsafe-inline'`,
                `cdn.jsdelivr.net`,
                `'unsafe-eval'`,
                `proxy.scalar.com`,
              ],
            },
          },
        }),
      )
      .use(
        swagger({
          path: '/docs',
          autoDarkMode: true,
          provider: 'scalar',
          exclude: ['/health'],
          ...swaggerOptions,
        }),
      )
      .listen(port)
  )
}
