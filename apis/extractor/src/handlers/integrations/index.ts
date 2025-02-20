import { getStaticProviderCount } from '@oogabooga/graph'
import type { Request, Response } from 'express'
import { CHAIN_ID } from '../../config.js'
import extractor from '../../extractor.js'

async function handler(_req: Request, res: Response) {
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
