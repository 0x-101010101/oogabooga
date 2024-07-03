import { apiKeys } from '@oogabooga/database/src/schema'
import { getEnvOrThrow, logger } from '@oogabooga/utils'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { schema } from 'sushi'
import { createApiKey } from '~/api-keys'

const PROD_DATABASE_URL = getEnvOrThrow('PROD_DATABASE_URL')

const queryClient = postgres(PROD_DATABASE_URL)
const db = drizzle(queryClient, { schema })

const batch = 2
const keysCount = 50

const main = async () => {
  const keys = await Promise.all(
    Array.from({ length: keysCount }, createApiKey),
  ).then((keys) =>
    keys.map((k, index) => ({ ...k, note: `${batch}:${index + 1}` })),
  )

  logger.info('Keys generated:', keysCount)

  await db
    .insert(apiKeys)
    .values(keys.map((k) => ({ hashedApiKey: k.hashed, note: k.note })))
  logger.info('Keys saved to database:', keysCount)

  const filename = `generated-api-keys-${batch}.txt`
  await Bun.write(filename, keys.map((k) => `${k.note},${k.plain}`).join('\n'))

  logger.info('Keys saved to file:', filename)
}

main()
  .then(() => {
    logger.info('Done')
    process.exit(0)
  })
  .catch((err) => logger.error(err))
