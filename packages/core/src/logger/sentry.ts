import * as Sentry from '@sentry/bun'
import * as SentryDeno from '@sentry/deno'

export const initSentry = (
  serviceId: string,
  sentryDns: string,
  sentryEnvironment: string,
) =>
  process.versions.bun
    ? Sentry.init({
        serverName: serviceId,
        dsn: sentryDns,
        environment: sentryEnvironment,
        tracesSampleRate: 0.01,
        skipOpenTelemetrySetup: true,
      })
    : SentryDeno.init({
        serverName: serviceId,
        dsn: sentryDns,
        environment: sentryEnvironment,
        tracesSampleRate: 0.01,
        skipOpenTelemetrySetup: true,
      })

export const captureException = Sentry.captureException
export const captureMessage = Sentry.captureMessage
