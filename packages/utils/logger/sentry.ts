import * as Sentry from '@sentry/bun'

export const initSentry = (
  serviceId: string,
  sentryDns: string,
  sentryEnvironment: string,
) =>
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

export const captureException = Sentry.captureException
export const captureMessage = Sentry.captureMessage
