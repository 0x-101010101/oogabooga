import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/schema/main-schema.ts',
  dialect: 'postgresql',
  out: './src/migrations',
  dbCredentials: {
    url: process.env['DATABASE_URL']!,
  },
})
