import { getEnvOrThrow } from '@oogabooga/core'
import {
  coreSchema,
  createCoreDb,
  createDb,
  mainSchema,
} from '@oogabooga/database'

const FROM_DATABASE_URL = getEnvOrThrow('FROM_DATABASE_URL')
const TO_DATABASE_URL = getEnvOrThrow('TO_DATABASE_URL')

const fromDb = createDb(FROM_DATABASE_URL)
const toDb = createCoreDb(TO_DATABASE_URL)

const main = async () => {
  const entries = await fromDb.select().from(mainSchema.apiKeys)

  await toDb.insert(coreSchema.apiKeys).values(
    entries.map(
      ({ hashedApiKey, note }) =>
        ({
          hashedApiKey,
          note,
        }) as const,
    ),
  )

  console.log(entries, entries.length)
}

main()
  .then(() => {
    console.log('Done')
    process.exit(0)
  })
  .catch((err) => console.error(err))
