import { Elysia } from '@oogabooga/core/elysia'
import { CHAIN_ID } from '../config'
import { CONNECTORS } from '../connectors'
import { aggregatorInfo } from '../constants'

export const aggregatorsHandler = new Elysia().get(
  '/aggregators',
  ({ set }) => {
    set.headers['cache-control'] = 's-maxage=3600, stale-while-revalidate=86400'

    const aggregatorsInfo = Object.keys(CONNECTORS[CHAIN_ID] || {}).map(
      (name) => aggregatorInfo[name as keyof typeof aggregatorInfo],
    )

    return aggregatorsInfo
  },
)
