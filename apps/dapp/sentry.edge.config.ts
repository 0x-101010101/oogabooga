// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { IS_DEV_ENV } from "@/config/env";

Sentry.init({
  dsn: "https://a5a7c63ad98cdbd3ea499705f591b33e@o4507107842392064.ingest.de.sentry.io/4507844291264592",
  tracesSampleRate: 1,
  debug: false,
  enabled: !IS_DEV_ENV,
});
