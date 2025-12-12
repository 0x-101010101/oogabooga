import swagger from '@elysiajs/swagger'
import {
  metrics,
  context as otelContext,
  propagation,
  SpanStatusCode,
  trace,
} from '@opentelemetry/api'
import { TypeBoxError } from '@sinclair/typebox'
import Elysia from 'elysia'
import type { LoggerProvider } from '../logger'

export { type Static, sse, t } from 'elysia'
export { Elysia }
export { SpanStatusCode, trace }

export const otelPlugin = createOtelPlugin()

export * from './typebox'

type SwaggerOptions = Parameters<typeof swagger>[0]

export type OpenTelemetryOptions = {
  serviceName?: string
  enabled?: boolean
}

declare global {
  interface BigInt {
    toJSON(): string
  }
}
BigInt.prototype.toJSON = function () {
  return this.toString()
}

const requestHeadersGetter = {
  get(carrier: Request, key: string): string | undefined {
    return carrier.headers.get(key) ?? undefined
  },
  keys(carrier: Request): string[] {
    return [...carrier.headers.keys()]
  },
}

export function createOtelPlugin() {
  const tracer = trace.getTracer('elysia')
  const meter = metrics.getMeter('elysia')

  const httpRequestCounter = meter.createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
  })

  const httpRequestDuration = meter.createHistogram(
    'http_request_duration_ms',
    {
      description: 'HTTP request duration in milliseconds',
      unit: 'ms',
    },
  )

  const httpActiveRequests = meter.createUpDownCounter('http_active_requests', {
    description: 'Number of active HTTP requests',
  })

  return new Elysia({ name: 'otel' })
    .derive({ as: 'global' }, ({ request }) => {
      const url = new URL(request.url)
      const startTime = performance.now()

      httpActiveRequests.add(1, {
        method: request.method,
        route: url.pathname,
      })

      const parentContext = propagation.extract(
        otelContext.active(),
        request,
        requestHeadersGetter,
      )

      const span = tracer.startSpan(
        `${request.method} ${url.pathname}`,
        {
          attributes: {
            'http.method': request.method,
            'http.url': request.url,
            'http.target': url.pathname,
          },
        },
        parentContext,
      )

      const spanContext = trace.setSpan(parentContext, span)

      return {
        otelSpan: span,
        otelContext: spanContext,
        otelStartTime: startTime,
        otelRoute: url.pathname,
        withOtelContext: <T>(fn: () => T): T =>
          otelContext.with(spanContext, fn),
      }
    })
    .onAfterResponse(
      { as: 'global' },
      ({ otelSpan, otelStartTime, otelRoute, set, request }) => {
        const status = typeof set.status === 'number' ? set.status : 200
        const duration = performance.now() - otelStartTime

        const metricAttributes = {
          method: request.method,
          route: otelRoute,
          status_code: String(status),
        }

        httpRequestCounter.add(1, metricAttributes)
        httpRequestDuration.record(duration, metricAttributes)
        httpActiveRequests.add(-1, {
          method: request.method,
          route: otelRoute,
        })

        if (otelSpan) {
          otelSpan.setAttribute('http.status_code', status)

          if (status >= 400) {
            otelSpan.setStatus({
              code: SpanStatusCode.ERROR,
              message: `HTTP ${status}`,
            })
          } else {
            otelSpan.setStatus({ code: SpanStatusCode.OK })
          }

          otelSpan.end()
        }
      },
    )
    .onError({ as: 'global' }, ({ otelSpan, error }) => {
      if (otelSpan && error instanceof Error) {
        otelSpan.setStatus({
          code: SpanStatusCode.ERROR,
          message: error.message || 'Unknown error',
        })
        otelSpan.recordException(error)
      }
    })
}

export function createElysiaCore<T extends string>({
  isHealthy,
  runOnStart,
  swaggerOptions,
  prefix,
  logger,
  otel,
}: {
  isHealthy?: () => boolean
  runOnStart?: (hostname: string | undefined) => Promise<void>
  swaggerOptions?: SwaggerOptions
  logger: LoggerProvider
  prefix: T
  otel?: OpenTelemetryOptions
}) {
  const app = new Elysia({
    prefix,
    serve: {
      idleTimeout: 30,
    },
  })

  if (otel?.enabled === true) {
    app.use(otelPlugin)
  }

  return app
    .onStart(async (opts) => {
      await runOnStart?.(opts.server?.hostname)
    })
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
    .get('/health', ({ status }) => {
      if (isHealthy === undefined) return 'ok'
      return isHealthy() ? 'ok' : status(503)
    })
}
