import * as Sentry from '@sentry/node'

export const initSentryForNodeRunTime = (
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

export const nodeEvent = Sentry.captureEvent
export const nodeException = Sentry.captureException
