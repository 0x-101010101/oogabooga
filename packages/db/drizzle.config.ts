import type { Config } from 'drizzle-kit'

export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  // Used for drizzle-studio
  driver: 'pg',
} satisfies Config
