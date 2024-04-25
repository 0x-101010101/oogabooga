import { getEnvOrThrow } from '@oogabooga/utils'
import type { Config } from 'drizzle-kit'

const CMS_DATABASE_URL = getEnvOrThrow('CMS_DATABASE_URL')

export default {
  schema: './lib/db.ts',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    database: 'CMS',
    connectionString: CMS_DATABASE_URL,
  },
} satisfies Config
