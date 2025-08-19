import { ChainId } from '@oogabooga/graph/chain'
import { BASES_TO_CHECK_TRADES_AGAINST } from '@oogabooga/graph/config'
import { TokenService } from '@oogabooga/tokens'
import { db, IMAGE_DOMAIN, publicClients } from '../config'

const CHAIN_ID = ChainId.BERACHAIN

const ts = new TokenService(db)
async function migrate() {
  const res = BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID].map((token) => ({
    address: token.address,
    tokenURI: getTokenURI(token.tokenURI ?? ''),
    tags: token.tags ?? [],
  }))
  // console.log(res.length)

  for (const token of res) {
    await ts.addTokenWithTags({
      chainId: CHAIN_ID,
      client: publicClients[CHAIN_ID],
      address: token.address,
      tokenURI: token.tokenURI,
      tags: token.tags,
      onTwap: true,
    })
    // console.log(res)
  }
}

function getTokenURI(url: string) {
  if (url.includes('dev.internal.oogabooga.io')) {
    return `${IMAGE_DOMAIN}/${url.split('/').at(-1)}`
  }

  return url
}

migrate()
