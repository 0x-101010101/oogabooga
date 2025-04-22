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
    ({ query: { provider }, error }) => {
      if (!provider) {
        return error(400, 'Provider query parameter is required')
      }
      return _.group(
        extractor
          .getCurrentPoolCodes()
          .filter((poolCode) => poolCode.liquidityProvider === provider),
        ({ liquidityProvider }) => liquidityProvider,
      )
    },
    {
      query: t.Object({
        provider: t.Enum(LiquidityProviders),
      }),
    },
  )
