import { logger } from '@oogabooga/core/logger'
import { config } from 'dotenv'
import * as z from 'zod'

logger.init('historical-pricing', 'N/A', 'N/A', 'N/A')
config()

const envsSchema = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']),
  LOG_LEVEL: z.string().default('INFO'),
  PRICING_DATABASE_URL: z
    .string({
      required_error: 'PriceHistory db url is required',
    })
    .nonempty()
    .default(''),
  SENTRY_DSN: z
    .string({
      required_error: 'Sentry dsn url is required',
    })
    .nonempty()
    .default(''),
  SENTRY_ENVIRONMENT: z
    .string({
      required_error: 'Sentry Env is required',
    })
    .nonempty()
    .default(''),
})

const envVars = {
  NODE_ENV: process.env.NODE_ENV,
  LOG_LEVEL: process.env['LOG_LEVEL']!,
  PRICING_DATABASE_URL: process.env['PRICING_DATABASE_URL']!,
  SENTRY_DSN: process.env['SENTRY_DSN']!,
  SENTRY_ENVIRONMENT: process.env['SENTRY_ENVIRONMENT']!,
}

try {
  envsSchema.parse(envVars)
} catch (error) {
  logger.error(`Error validating environment variables: ${error}`)
  process.exit(1)
}

type EnvConfig = {
  env: string | undefined
  logLevel: string | undefined
  pricingDbUrl: string
  sentryDsn: string
  sentryEnv: string
}

const appConfig: EnvConfig = {
  env: envVars.NODE_ENV,
  logLevel: envVars.LOG_LEVEL,
  pricingDbUrl: envVars.PRICING_DATABASE_URL,
  sentryDsn: envVars.SENTRY_DSN,
  sentryEnv: envVars.SENTRY_ENVIRONMENT,
}

export default appConfig
