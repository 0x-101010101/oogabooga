import type { RouterProvider } from '@oogabooga/router'
import type { Request, Response } from 'express'

function handler(client: RouterProvider) {
  const { extractorClient } = client
  return async (_req: Request, res: Response) => {
    res.setHeader(
      'Cache-Control',
      's-maxage=3600, stale-while-revalidate=86400',
    )
    res.json(extractorClient.getLiquidityProviders())
  }
}

export const liquidityProviders = handler
