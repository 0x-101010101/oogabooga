import { IS_DEV_ENV } from '@/config/env'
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
})
