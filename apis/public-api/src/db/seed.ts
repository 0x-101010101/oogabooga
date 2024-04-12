import { hashApiKey } from '~/api-keys'
import { db } from '.'
import * as schema from './schema'

const main = async () => {
  try {
    console.log('Seeding database')
    // Delete all data
    await db.delete(schema.apiKeys)

    // Insert Minimum Data
    await db.insert(schema.apiKeys).values([
      {
        hashedApiKey: await hashApiKey(
          'Ih4bf6HlGlyfcGKvplQzVJjXgm6qnlv7HgA8lGQhmKo',
        ),
        note: 'Key 1',
      },
      {
        hashedApiKey: await hashApiKey(
          'vx8VhXU1ftfHLiDpxpQ5hDEet9UFgxDyTgS_uX8NqkY',
        ),
        note: 'Key 2',
      },
      {
        hashedApiKey: await hashApiKey(
          'umzG8eL4IJjTTb3PorJ8nwIHoaT8jYbtNjwE9-InWIM',
        ),
        note: 'Key 3',
      },
    ])
  } catch (error) {
    console.error(error)
    throw new Error('Failed to seed database')
  }
}

main().then(() => {
  console.log('Seeding successful')
  return process.exit(0)
})
