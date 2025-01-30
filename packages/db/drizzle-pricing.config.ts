import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/schema/historical-pricing-schema.ts',
  dialect: 'postgresql',
  out: './src/migrations/historical-pricing',
  dbCredentials: {
    url: process.env['PRICING_DATABASE_URL']!,
  },
  verbose: true,
  strict: true,
})
