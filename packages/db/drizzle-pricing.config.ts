import { defineConfig } from 'drizzle-kit'

const PRICING_DATABASE_URL = process.env['PRICING_DATABASE_URL']
if (!PRICING_DATABASE_URL) throw new Error('PRICING_DATABASE_URL undefined')

export default defineConfig({
  schema: './src/schema/historical-pricing-schema.ts',
  dialect: 'postgresql',
  out: './src/migrations/historical-pricing',
  dbCredentials: {
    url: PRICING_DATABASE_URL,
  },
  verbose: true,
  strict: true,
})
