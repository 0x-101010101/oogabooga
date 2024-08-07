import type { Request, Response } from 'express'
import { getStaticProviderCount } from 'sushi'
import { CHAIN_ID, EXTRACTOR_CONFIG } from '../../config.js'

async function handler(req: Request, res: Response) {
  const { chainId } = req.params

  if (chainId === undefined || Number(chainId) !== CHAIN_ID) {
    return res.status(400)
  }

  const extractorConfig = EXTRACTOR_CONFIG[CHAIN_ID]

  return res.send(
    (
      1 + // NativeWrapBridge
      (extractorConfig.factoriesV2?.length ?? 0) +
      (extractorConfig.factoriesV3?.length ?? 0) +
      (extractorConfig.factoriesAlgebra?.length ?? 0) +
      (extractorConfig.factoriesIzumi?.length ?? 0) +
      (extractorConfig.poolsBeradrome?.length ?? 0) +
      (extractorConfig.factoriesBex?.length ?? 0) +
      (extractorConfig.factoriesBerp?.length ?? 0) +
      (extractorConfig.factoryHoneySwap ? 1 : 0) +
      // Get how many static pool providers there are
      getStaticProviderCount(CHAIN_ID)
    ) // Bend
      .toString(),
  )
}

export default handler
