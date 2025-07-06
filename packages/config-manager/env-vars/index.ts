import { z } from '@oogabooga/core/zod'
import { zNodeEnv, zPort } from './schemas'

export * from './schemas'

export const baseEnvVars = z.object({
  PORT: zPort(),
  SENTRY_DSN: z.string().url(),
  SENTRY_ENVIRONMENT: z.string(),
  NODE_ENV: zNodeEnv,
})

export function getEnvVarsWithBase<T extends z.ZodRawShape>(additional: T) {
  const mergedSchema = baseEnvVars.extend(additional)
  return mergedSchema.parse(process.env)
}
