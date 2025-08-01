import { Elysia } from '@oogabooga/core/elysia'
import { CHAIN_ID } from '../config'
import { CONNECTORS } from '../connectors'

export const aggregatorsHandler = new Elysia().get(
  '/aggregators',
  ({ set }) => {
    set.headers['cache-control'] = 's-maxage=3600, stale-while-revalidate=86400'

    const connectedAggregators = Object.keys(CONNECTORS[CHAIN_ID] || {})

    return connectedAggregators
  },
)
