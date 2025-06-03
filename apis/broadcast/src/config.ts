import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'

export const { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } = getEnvVarsWithBase({
  PORT: zPort(90),
})
