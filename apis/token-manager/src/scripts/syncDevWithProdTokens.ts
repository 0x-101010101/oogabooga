import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { TokenService } from '@oogabooga/tokens'
import { chainClient } from '../config'

logger.init('New service', '80094', '', '')

const { DEV_DB_URL, PROD_DB_URL } = z
  .object({
    DEV_DB_URL: z.string().url(),
    PROD_DB_URL: z.string().url(),
  })
  .parse(process.env)

export const devDb = createCoreDb(DEV_DB_URL)
export const prodDb = createCoreDb(PROD_DB_URL)

const tsDev = new TokenService(devDb)
const tsProd = new TokenService(prodDb)

async function migrate() {
  const allTokens = await tsProd.getTokens()

  logger.info('Total', allTokens.length)

  tsDev.removeTokensAll()

  logger.info('Deleted')

  for (const token of allTokens) {
    logger.info('Migrating', token.symbol)
    await tsDev.addTokenWithTags(
      chainClient,
      token.address,
      token.tokenURI,
      token.tags,
    )
  }

  logger.info('Complete')
}

await migrate()
