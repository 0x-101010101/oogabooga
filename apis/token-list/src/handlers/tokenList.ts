import { Request, Response } from 'express'
import { ChainId } from 'sushi/chain'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import { Native } from 'sushi/currency'

async function handler(_: Request, response: Response) {
  response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600')

  if (!BASES_TO_CHECK_TRADES_AGAINST[ChainId.BERACHAIN]) {
    return response.status(500).json({ error: 'Error showing tokens' })
  }

  return response
    .status(200)
    .json([
      Native.onChain(ChainId.BERACHAIN),
      ...BASES_TO_CHECK_TRADES_AGAINST[ChainId.BERACHAIN]!,
    ])
}

export default handler
