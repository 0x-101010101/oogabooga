import { getEnvVarsWithBase } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'

export const {
  PONDER_DATABASE_URL,
  NODE_ENV,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  DRY_RUN,
  TWITTER_APP_KEY,
  TWITTER_APP_SECRET,
  TWITTER_ACCESS_TOKEN,
  TWITTER_ACCESS_SECRET,
} = getEnvVarsWithBase({
  PONDER_DATABASE_URL: z.string().url(),
  DRY_RUN: zBoolean({ defaultValue: false }),
  TWITTER_APP_KEY: z.string(),
  TWITTER_APP_SECRET: z.string(),
  TWITTER_ACCESS_TOKEN: z.string(),
  TWITTER_ACCESS_SECRET: z.string(),
})
