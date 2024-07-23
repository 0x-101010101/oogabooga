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
    integrations: [new Sentry.Integrations.Http({ tracing: true })],
    tracesSampleRate: 0.01,
  })

export const captureException = Sentry.captureException
export const captureMessage = Sentry.captureMessage
