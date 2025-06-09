import { _ } from '@oogabooga/core/radash'
import { LiquidityProviders } from '@oogabooga/graph'
import { Elysia, t } from 'elysia'
import extractor from '../../extractor'

export const extractorInsights = new Elysia()
  .get('/extractor-insights', () => {
    const poolCodes = extractor.getCurrentPoolCodes()
    return _.group(poolCodes, ({ liquidityProvider }) => liquidityProvider)
  })
  .get(
    '/provider-insights',
    ({ query: { providers }, error }) => {
      if (!providers || providers.length === 0) {
        return error(400, 'At least one provider must be specified')
      }
      return _.group(
        extractor
          .getCurrentPoolCodes()
          .filter((poolCode) => providers.includes(poolCode.liquidityProvider)),
        ({ liquidityProvider }) => liquidityProvider,
      )
    },
    {
      query: t.Object({
        providers: t.Array(t.Enum(LiquidityProviders)),
      }),
    },
  )
