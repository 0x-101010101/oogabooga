import { logger } from '@oogabooga/core/logger'
import { serializePoolsBinary } from '@oogabooga/graph'
import { ADDITIONAL_BASES } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import type { Request, Response } from 'express'
import type { Address } from 'viem'
import { CHAIN_ID } from '../../config.js'
import extractor from '../../extractor.js'

async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 's-maxage=60')
  const start = performance.now()
  const blockNumber = extractor.logFilter.lastProcessedBlock?.number
  const gasPrice = extractor.gasPriceProvider.getCurrentGasPrice()

  if (!blockNumber) {
    return res.status(400).json({
      error: 'Block number is undefined. Cannot serialize pools.',
    })
  }

  if (!gasPrice) {
    return res.status(401).json({
      error: 'Gas Price is undefined. Cannot serialize pools.',
    })
  }
  const addr0 = req.params['addr0'] as Address
  const addr1 = req.params['addr1'] as Address
  const tokenManager = extractor.tokenManager
  const token0 = tokenManager.getKnownToken(addr0 as Address)
  const token1 = tokenManager.getKnownToken(addr1 as Address)
  if (!token0 || !token1) {
    return res.status(422).send(`Unknown token ${token0 ? addr0 : addr1}`)
  }

  const additional0: Token[] =
    ADDITIONAL_BASES[CHAIN_ID]?.[token0.wrapped.address] ?? []
  const additional1: Token[] =
    ADDITIONAL_BASES[CHAIN_ID]?.[token1.wrapped.address] ?? []
  const poolCodes = await extractor.getPoolCodesBetweenTokenSets(
    [token0, ...additional0],
    [token1, ...additional1],
  )
  const serializedPools = serializePoolsBinary(poolCodes, blockNumber, gasPrice)

  logger.info(
    `Pools binary serialization: ${poolCodes.length} pools ${Math.round(
      performance.now() - start,
    )}ms`,
  )

  res.setHeader('Content-Type', 'application/octet-stream')
  res.set('Content-Type', 'application/octet-stream')
  return res.end(serializedPools)
}

export default handler
