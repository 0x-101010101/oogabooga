import { opentelemetry } from '@elysiajs/opentelemetry'
import swagger from '@elysiajs/swagger'
import { TypeBoxError } from '@sinclair/typebox'
import Elysia from 'elysia'
import type { LoggerProvider } from '../logger'

export { t } from 'elysia'
export { Elysia }

export * from './typebox'

type SwaggerOptions = Parameters<typeof swagger>[0]

// Automatically turn bigints to strings upon serializing
declare global {
  interface BigInt {
    toJSON(): string
  }
}
BigInt.prototype.toJSON = function () {
  return this.toString()
}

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
    new Elysia({
      prefix,
      serve: {
        idleTimeout: 10,
      },
    })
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
            logger.error('Unexpected error', error, code)
            return 'Unexpected error'
          }
        }
      })
      .use(opentelemetry())
      .use(
        swagger({
          path: '/docs',
          autoDarkMode: true,
          provider: 'scalar',
          scalarConfig: {
            spec: {
              url: `docs/json`,
            },
          },
          exclude: ['/health'],
          ...swaggerOptions,
        }),
      )
      .get('/health', ({ error }) => {
        if (isHealthy === undefined) return 'ok'
        return isHealthy() ? 'ok' : error(503)
      })
      .listen(port)
  )
}
