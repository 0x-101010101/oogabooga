import { logger } from '@oogabooga/core/logger'
import { config } from 'dotenv'
import * as z from 'zod'

config()
logger.init('auth-api', 'N/A', '', '')

const envsSchema = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']),
  LOG_LEVEL: z.string().default('INFO'),
  PRICING_DATABASE_URL: z
    .string({
      required_error: 'PriceHistory db url is required',
    })
    .nonempty(),
})

const envVars = {
  NODE_ENV: process.env.NODE_ENV,
  LOG_LEVEL: process.env['LOG_LEVEL']!,
  PRICING_DATABASE_URL: process.env['PRICING_DATABASE_URL']!,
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
}

const appConfig: EnvConfig = {
  env: envVars.NODE_ENV,
  logLevel: envVars.LOG_LEVEL,
  pricingDbUrl: envVars.PRICING_DATABASE_URL,
}

export default appConfig
