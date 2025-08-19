import { ChainId } from '@oogabooga/graph/chain'
import { TokenService } from '@oogabooga/tokens'
import { getAddress } from 'viem'
import { db, publicClients } from '../config'
import hyperswapTokens from './hyperswap-tokens.json' with { type: 'json' }

const CHAIN_ID = ChainId.HYPER_EVM

const ts = new TokenService(db)

async function migrate() {
  for (const token of hyperswapTokens.tokens) {
    await ts.addTokenWithTags({
      chainId: CHAIN_ID,
      client: publicClients[CHAIN_ID],
      address: getAddress(token.address),
      tokenURI: token.logoURI,
      tags: token.tags,
      onTwap: true,
    })
  }
}

migrate()

process.exit(0)
