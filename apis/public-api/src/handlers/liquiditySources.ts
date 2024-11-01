import { Elysia, t } from '@oogabooga/core/elysia'
import { LiquidityProviders } from 'sushi'
import { routerProvider } from '~/providers'

const liquiditySourcesApi = new Elysia({
  prefix: '/liquidity-sources',
  tags: ['Liquidity Sources'],
})
  .decorate('extractor', routerProvider.extractorClient)
  .get(
    '',
    async ({ set, extractor }) => {
      set.headers['Cache-Control'] =
        's-maxage=3600, stale-while-revalidate=86400'

      return extractor.getLiquidityProviders()
    },
    {
      response: { 200: t.Array(t.Enum(LiquidityProviders)) },
      detail: {
        summary: 'Liquidity Sources',
        description:
          'Get all the liquidity sources available on the router to be used on swap',
      },
    },
  )

export default liquiditySourcesApi
