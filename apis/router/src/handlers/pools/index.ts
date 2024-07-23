import type { RouterProvider } from '@oogabooga/router'
import type { Request, Response } from 'express'
import { getStaticPoolCodes } from 'sushi/router'
import { CHAIN_ID } from '../../config.js'

function handler(client: RouterProvider) {
  const { extractorClient } = client
  return async (_req: Request, res: Response) => {
    res.setHeader(
      'Cache-Control',
      's-maxage=3600, stale-while-revalidate=86400',
    )
    const poolCodes = extractorClient.getCurrentPoolCodes()
    poolCodes.push(...getStaticPoolCodes(CHAIN_ID))

    const liquidityProviders = new Set<string>()

    poolCodes.forEach((poolCode) => {
      liquidityProviders.add(poolCode.liquidityProvider)
    })

    const liquidityProvidersArray = Array.from(liquidityProviders)
    res.json(liquidityProvidersArray)
  }
}

export const liquidityProviders = handler
