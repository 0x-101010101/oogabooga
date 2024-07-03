import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { createMigrationDb } from '~/index'

const main = async () => {
  const DATABASE_URL = process.env['DATABASE_URL']
  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL is not set')
  }

  const db = createMigrationDb(DATABASE_URL)

  try {
    await migrate(db, {
      migrationsFolder: 'src/migrations',
    })

    console.log('Migration successful')
  } catch (error) {
    console.error('Migration failed', error)
    process.exit(1)
  }
}

main().then(() => process.exit(0))
