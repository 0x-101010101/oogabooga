import { Elysia, type Static } from '@oogabooga/core/elysia'
import { tLiquidityProvidersSchema } from '@oogabooga/graph'
import { CHAIN_ID } from '../config'
import { extractorClient } from '../providers'

type LiquidityProviders = Static<ReturnType<typeof tLiquidityProvidersSchema>>

const liquiditySourcesApi = new Elysia({
  prefix: '/liquidity-sources',
  tags: ['Liquidity Sources'],
})
  .decorate('extractor', extractorClient)
  .get(
    '',
    async ({ set, extractor }) => {
      set.headers['Cache-Control'] =
        's-maxage=3600, stale-while-revalidate=86400'

      return extractor.getLiquidityProviders() as LiquidityProviders
    },
    {
      response: {
        200: tLiquidityProvidersSchema(CHAIN_ID),
      },
      detail: {
        summary: 'Liquidity Sources',
        description:
          'Get all the liquidity sources available on the router to be used on swap',
      },
    },
  )

export default liquiditySourcesApi
