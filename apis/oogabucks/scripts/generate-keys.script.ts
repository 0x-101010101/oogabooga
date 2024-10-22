import { createApiKey } from '@oogabooga/auth'
import { createDb } from '@oogabooga/database'
import { oogaBuckApiKeys } from '@oogabooga/database/src/schema/main-schema'
import { getEnvOrThrow } from '@oogabooga/utils'

const DATABASE_URL = getEnvOrThrow('DATABASE_URL')

const db = createDb(DATABASE_URL)

const users = ['bruno', 'razvan', 'roman', 'kevin', 'fw', 'zhou', 'witcheer']

const main = async () => {
  const keys = await Promise.all(
    users.map(async (user) => ({
      user,
      key: await createApiKey(),
    })),
  )

  console.log('Keys generated:', keys.length)

  const data = keys.map(({ key: k, user }) => ({
    hashedApiKey: k.hashed,
    user: user,
  }))

  await db.insert(oogaBuckApiKeys).values(data)

  console.log('Keys saved to database:', data.length)

  const filename = `generated-keys-${new Date().toISOString()}.csv`
  await Bun.write(
    filename,
    keys.map(({ key, user }) => `${user},${key.plain}`).join('\n'),
  )

  console.log('Keys saved to file:', filename)
}

main()
  .then(() => {
    console.log('Done')
    process.exit(0)
  })
  .catch((err) => console.error(err))
