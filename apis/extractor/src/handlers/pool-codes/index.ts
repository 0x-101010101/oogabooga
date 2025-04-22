import { logger } from '@oogabooga/core/logger'
import { serializePoolCodesJSON } from '@oogabooga/graph/serializer'
import { Elysia } from 'elysia'
import { CHAIN_ID, POOLS_SERIALIZATION_INTERVAL } from '../../config.js'
import extractor from '../../extractor.js'

let lastPools: object = {}
let lastPoolsSerializationTime = 0

export const poolsCodes = new Elysia().get('/pools', ({ set }) => {
  set.headers['Cache-Control'] =
    'maxage=1, s-maxage=1, stale-while-revalidate=59'

  if (
    Date.now() - lastPoolsSerializationTime >
    POOLS_SERIALIZATION_INTERVAL(CHAIN_ID)
  ) {
    const start = performance.now()
    const poolCodes = extractor.getCurrentPoolCodes()
    try {
      lastPools = serializePoolCodesJSON(poolCodes)
    } catch (e) {
      logger.error('Error serializing pools', e)
    }
    lastPoolsSerializationTime = Date.now()
    logger.info(
      `Pools serialization: ${poolCodes.length} pools ${Math.round(
        performance.now() - start,
      )}ms`,
    )
  }

  return lastPools
})
