import { defineConfig } from 'drizzle-kit'

const DATABASE_URL = process.env['DATABASE_URL']
if (!DATABASE_URL) throw new Error('DATABASE_URL undefined')

export default defineConfig({
  schema: './src/schema/main-schema.ts',
  dialect: 'postgresql',
  out: './src/migrations',
  dbCredentials: {
    url: DATABASE_URL,
  },
})
