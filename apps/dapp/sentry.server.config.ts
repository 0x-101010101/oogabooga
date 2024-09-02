// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import { IS_DEV_ENV } from '@/config/env'
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: 'https://a5a7c63ad98cdbd3ea499705f591b33e@o4507107842392064.ingest.de.sentry.io/4507844291264592',
  tracesSampleRate: 0,
  debug: false,
  enabled: !IS_DEV_ENV,
})
