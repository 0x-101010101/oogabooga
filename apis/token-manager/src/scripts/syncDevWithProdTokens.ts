import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph/chain'
import { TokenService } from '@oogabooga/tokens'
import { publicClients } from '../config'

const CHAIN_ID = ChainId.HYPER_EVM

logger.init('New service', CHAIN_ID.toString(), '', '')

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
  const allTokens = await tsProd.getTokens(CHAIN_ID)

  logger.info('Total', allTokens.length)

  tsDev.removeTokensAll(CHAIN_ID)

  logger.info('Deleted')

  for (const token of allTokens) {
    logger.info('Migrating', token.symbol)
    await tsDev.addTokenWithTags({
      chainId: CHAIN_ID,
      client: publicClients[CHAIN_ID],
      address: token.address,
      tokenURI: token.tokenURI,
      tags: token.tags,
      onTwap: token.onTwap,
    })
  }

  logger.info('Complete')
}

await migrate()

process.exit(0)
