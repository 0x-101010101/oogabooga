import { aggregatorInfo } from '@oogabooga/aggregator'
import { Elysia } from '@oogabooga/core/elysia'
import { CHAIN_ID, CONNECTORS } from '../config'
import { aggregatorsListResponseSchema } from '../schemas'

export const aggregatorsHandler = new Elysia().get(
  '/aggregators',
  ({ set }) => {
    set.headers['cache-control'] = 's-maxage=3600, stale-while-revalidate=86400'

    const aggregatorsInfo = Object.keys(CONNECTORS[CHAIN_ID] || {}).map(
      (name) => aggregatorInfo[name as keyof typeof aggregatorInfo],
    )

    return aggregatorsInfo
  },
  {
    tags: ['Aggregator'],
    description: 'Get the list of aggregators',
    summary: 'Get the list of aggregators',
    response: aggregatorsListResponseSchema,
    responses: {
      200: {
        description: 'The list of aggregators',
        content: {
          'application/json': {
            schema: aggregatorsListResponseSchema,
          },
        },
      },
    },
  },
)
