import { defineConfig } from 'drizzle-kit'

const PRICING_DATABASE_URL = process.env['DATABASE_URL']
if (!PRICING_DATABASE_URL) throw new Error('DATABASE_URL undefined')

export default defineConfig({
  schema: './src/schema/main-schema.ts',
  dialect: 'postgresql',
  out: './src/migrations',
  dbCredentials: {
    url: process.env['DATABASE_URL']!,
  },
})
