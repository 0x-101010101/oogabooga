import type { Request, Response } from 'express'
import type { Address } from 'viem'
import extractor from '../../extractor.js'

async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 's-maxage=3600')

  const address = req.params['address'] as Address
  const tokenManager = extractor.tokenManager
  let token = tokenManager.getKnownToken(address as Address)
  if (token === undefined) {
    token = await tokenManager.findToken(address as Address)
  }
  if (token)
    return res.json({
      chainId: token.chainId,
      address: token.address,
      decimals: token.decimals,
      symbol: token.symbol,
      name: token.name,
    })
  else return res.status(422).send(`Unknown token ${address}`)
}

export default handler
