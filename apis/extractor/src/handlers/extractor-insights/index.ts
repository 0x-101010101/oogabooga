import { Elysia, t } from '@oogabooga/core/elysia'
import { _ } from '@oogabooga/core/radash'
import { tLiquidityProvidersSchema } from '@oogabooga/graph/router'
import { CHAIN_ID } from '../../config'
import { extractor } from '../../extractor'

export const extractorInsights = new Elysia()
  .get('/extractor-insights', () => {
    const rawPools = extractor.getCurrentPoolCodes()

    const blockNumber = extractor.logFilter.lastProcessedBlock
    const poolCodes = _.group(
      rawPools,
      ({ liquidityProvider }) => liquidityProvider,
    )
    return { blockNumber, poolCodes }
  })
  .get(
    '/provider-insights',
    ({ query: { providers }, status }) => {
      if (!providers || providers.length === 0) {
        return status(400, 'At least one provider must be specified')
      }
      const blockNumber = extractor.logFilter.lastProcessedBlock
      const poolCodes = _.group(
        extractor.getCurrentPoolCodes().filter((poolCode) => {
          return (providers as string[]).includes(poolCode.liquidityProvider) // todo needs to change extractor typing to fully support this
        }),
        ({ liquidityProvider }) => liquidityProvider,
      )
      return { blockNumber, poolCodes }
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
