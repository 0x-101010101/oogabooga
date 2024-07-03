import * as Sentry from '@sentry/bun'

export const initSentryForBunRunTime = (
  serviceId: string,
  sentryDns: string,
  sentryEnvironment: string,
) => {
  Sentry.init({
    serverName: serviceId,
    dsn: sentryDns,
    environment: sentryEnvironment,
    integrations: [
      new Sentry.Integrations.Http({ tracing: true }),
      Sentry.captureConsoleIntegration({
        levels: ['error'],
      }),
    ],
    tracesSampleRate: 0.1,
  })
}

export const bunEvent = Sentry.captureEvent
export const bunException = Sentry.captureException
