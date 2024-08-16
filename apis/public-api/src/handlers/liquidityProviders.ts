import { Elysia, t } from 'elysia'
import { LiquidityProviders } from 'sushi'
import { routerProvider } from '~/providers'

const liquidityProviderApi = new Elysia({
  prefix: '/liquidity-sources',
  tags: ['Liquidity Source'],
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

export default liquidityProviderApi
