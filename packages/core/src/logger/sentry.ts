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
    tracesSampleRate: 0.01,
    sampleRate: 0.1,
    skipOpenTelemetrySetup: true,
  })

export const captureException = Sentry.captureException
export const captureMessage = Sentry.captureMessage
