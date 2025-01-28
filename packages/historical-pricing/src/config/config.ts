import { logger } from '@oogabooga/core/logger'
import { config } from 'dotenv'
import * as z from 'zod'

const env = process.env.NODE_ENV || 'development'
const path = env !== 'production' ? '.env' : `.env.${env}`

config({ path })
config({ path: '.env' })

const envsSchema = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']),
  LOG_LEVEL: z.string().default('INFO'),
  PRICING_DATABASE_URL: z.string({
    required_error: 'PriceHistory db url is required',
  }),
})

const envVars = {
  NODE_ENV: process.env.NODE_ENV,
  LOG_LEVEL: process.env['LOG_LEVEL'],
  PRICING_DATABASE_URL: process.env['PRICING_DATABASE_URL'],
}

try {
  envsSchema.parse(envVars)
} catch (error) {
  logger.error(`Error validating environment variables: ${error}`)
  process.exit(1)
}

type EnvConfig = {
  env: string
  logLevel: string
  pricingDbUrl: string
}

const appConfig: EnvConfig = {
  env: envVars.NODE_ENV as string,
  logLevel: envVars.LOG_LEVEL as string,
  pricingDbUrl: envVars.PRICING_DATABASE_URL as string,
}

export default appConfig
