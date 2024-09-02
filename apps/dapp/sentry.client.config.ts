import { IS_DEV_ENV } from '@/config/env'
import { EXCLUDED_ERROR_MESSAGES } from '@/lib/constants'
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: 'https://a5a7c63ad98cdbd3ea499705f591b33e@o4507107842392064.ingest.de.sentry.io/4507844291264592',
  tracesSampleRate: 0,
  debug: true,
  replaysOnErrorSampleRate: 0.1,
  replaysSessionSampleRate: 0.1,
  enabled: !IS_DEV_ENV,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
      maskAllInputs: false,
    }),
  ],
  beforeSend(event) {
    const exceptionValue = event.exception?.values?.[0].value
    if (EXCLUDED_ERROR_MESSAGES.some((msg) => exceptionValue?.includes(msg))) {
      return null
    }

    return event
  },
})
