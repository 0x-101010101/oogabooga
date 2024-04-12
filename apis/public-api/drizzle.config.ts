import type { Config } from 'drizzle-kit'
import { DATABASE_URL } from '~/config'

export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    connectionString: DATABASE_URL,
  },
  // Used for drizzle-studio
  driver: 'pg',
} satisfies Config
