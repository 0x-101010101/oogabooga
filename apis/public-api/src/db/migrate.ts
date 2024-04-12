import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { DATABASE_URL } from '~/config'

const migrationClient = postgres(DATABASE_URL, { max: 1 })
const db = drizzle(migrationClient)

const main = async () => {
  try {
    await migrate(db, {
      migrationsFolder: 'src/db/migrations',
    })

    console.log('Migration successful')
  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

main().then(() => process.exit(0))
