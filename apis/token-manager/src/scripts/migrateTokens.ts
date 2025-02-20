import { ChainId } from '@oogabooga/graph'
import { BASES_TO_CHECK_TRADES_AGAINST } from '@oogabooga/graph/config'
import { TokenService } from '@oogabooga/tokens'
import { IMAGE_DOMAIN, chainClient, db } from '../config'

const ts = new TokenService(db)
async function migrate() {
  const res = BASES_TO_CHECK_TRADES_AGAINST[ChainId.BERACHAIN].map((token) => ({
    address: token.address,
    tokenURI: getTokenURI(token.tokenURI ?? ''),
    tags: token.tags ?? [],
  }))
  // console.log(res.length)

  for (const token of res) {
    await ts.addTokenWithTags(
      chainClient,
      token.address,
      token.tokenURI,
      token.tags,
    )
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
