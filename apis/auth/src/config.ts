import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'

export const { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT, DATABASE_URL } =
  getEnvVarsWithBase({
    PORT: zPort(8080),
    DATABASE_URL: z.string().url(),
  })
