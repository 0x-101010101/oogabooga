import { getEnvVarsWithBase } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'

const { NODE_ENV, PRICING_DATABASE_URL } = getEnvVarsWithBase({
  PRICING_DATABASE_URL: z.string().url(),
})

export const appConfig = {
  pricingDbUrl: PRICING_DATABASE_URL,
  env: NODE_ENV,
}
