import { createApiKey } from '@oogabooga/auth'
import { getEnvOrThrow } from '@oogabooga/core'
import { createCoreDb } from '@oogabooga/database'
import { apiKeys } from '@oogabooga/database/src/schema/core-schema'

const PROD_DATABASE_URL = getEnvOrThrow('PROD_DATABASE_URL')

const db = createCoreDb(PROD_DATABASE_URL)

const batch = 7
const keysCount = 50

const main = async () => {
  const keys = await Promise.all(
    Array.from({ length: keysCount }, createApiKey),
  ).then((keys) =>
    keys.map((k, index) => ({ ...k, note: `${batch}:${index + 1}` })),
  )

  console.log('Keys generated:', keysCount)

  const data = keys.map((k) => ({ hashedApiKey: k.hashed, note: k.note }))

  await db.insert(apiKeys).values(data)

  console.log('Keys saved to database:', keysCount)

  const filename = `generated-api-keys-${batch}.txt`
  await Bun.write(filename, keys.map((k) => `${k.note},${k.plain}`).join('\n'))

  console.log('Keys saved to file:', filename)
}

main()
  .then(() => {
    console.log('Done')
    process.exit(0)
  })
  .catch((err) => console.error(err))
