import { Elysia } from '@oogabooga/core/elysia'
import { routerProvider } from '../../services'

export const liquidityProviders = new Elysia()
  .decorate({ extractor: routerProvider.extractorClient })
  .get('/liquidity-providers', ({ extractor, set }) => {
    set.headers['cache-control'] = 's-maxage=3600, stale-while-revalidate=86400'
    return extractor.getLiquidityProviders()
  })
