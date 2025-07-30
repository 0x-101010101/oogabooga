import * as Sentry from '@sentry/nextjs'
import { IS_DEV_ENV } from '@/config/env'
import { EXCLUDED_ERROR_MESSAGES } from '@/lib/constants/constants'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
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
