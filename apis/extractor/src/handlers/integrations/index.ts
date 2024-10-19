import type { Request, Response } from 'express'
import { getStaticProviderCount } from 'sushi'
import { CHAIN_ID } from '../../config.js'
import extractor from '../../extractor.js'

async function handler(req: Request, res: Response) {
  const { chainId } = req.params

  if (chainId === undefined || Number(chainId) !== CHAIN_ID) {
    return res.status(400)
  }

  const providers = new Set(
    extractor
      .getCurrentPoolCodes()
      .map((poolCode) => poolCode.liquidityProvider),
  )

  return res.send(
    (
      1 + // NativeWrapBridge
      providers.size +
      // Get how many static pool providers there are
      getStaticProviderCount(CHAIN_ID)
    ) // Bend
      .toString(),
  )
}

export default handler
