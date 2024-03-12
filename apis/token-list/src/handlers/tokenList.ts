import { Request, Response } from 'express'
import { ChainId } from 'sushi/chain'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'

async function handler(_: Request, response: Response) {
  response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600')

  return response
    .status(200)
    .json(BASES_TO_CHECK_TRADES_AGAINST[ChainId.BERACHAIN])
}

export default handler
