import { Elysia, t } from '@oogabooga/core/elysia'
import { _ } from '@oogabooga/core/radash'
import { tLiquidityProvidersSchema } from '@oogabooga/graph/router'
import { CHAIN_ID } from '../../config'
import { extractor } from '../../extractor'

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
        extractor.getCurrentPoolCodes().filter((poolCode) => {
          return (providers as string[]).includes(poolCode.liquidityProvider) // todo needs to change extractor typing to fully support this
        }),
        ({ liquidityProvider }) => liquidityProvider,
      )
    },
    {
      query: t.Object({
        providers: tLiquidityProvidersSchema(CHAIN_ID),
      }),
    },
  )
  .get('/extractor-state', () => {
    return extractor.getCurrentPoolState()
  })
