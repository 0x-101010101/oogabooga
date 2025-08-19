import { isSameAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph/chain'
import { TokenService } from '@oogabooga/tokens'
import type { Address } from 'viem'
import { publicClients } from '../config'

const CHAIN_ID = ChainId.HYPER_EVM

logger.init('Script', CHAIN_ID.toString(), '', '')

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

const ignoreList = [
  '0x5C43a5fEf2b056934478373A53d1cb08030fd382',
] satisfies Address[]

async function migrate() {
  const prodTokens = await tsProd.getTokens(CHAIN_ID)
  const devTokens = await tsDev.getTokens(CHAIN_ID)

  const notInProdTokens = devTokens
    .filter(
      (x) =>
        prodTokens.findIndex((y) => isSameAddress(y.address, x.address)) === -1,
    )
    .filter((x) => ignoreList.findIndex((y) => isSameAddress(x.address, y)))

  logger.info(`Tokens not in prod ${notInProdTokens.length}`, notInProdTokens)

  for (const token of notInProdTokens) {
    logger.info('Migrating', token.symbol)
    await tsProd.addTokenWithTags({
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
