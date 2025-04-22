import { logger } from '@oogabooga/core/logger'
import { Elysia } from 'elysia'
import {
  CHAIN_ID,
  REQUESTED_PAIRS_SERIALIZATION_INTERVAL,
} from '../../config.js'
import extractor from '../../extractor.js'

let lastPairs: { tokens: string[]; pairs: Record<number, number[]> } = {
  tokens: [],
  pairs: {},
}
let lastPairsSerializationTime = 0

export const requestedPairs = new Elysia()
  .decorate({
    extractor,
  })
  .get(
    '/requested-pairs',
    async ({ set, extractor }) => {
      set.headers['Cache-Control'] = 's-maxage=60'

      if (
        Date.now() - lastPairsSerializationTime >
        REQUESTED_PAIRS_SERIALIZATION_INTERVAL(CHAIN_ID)
      ) {
        const start = performance.now()
        const pairs = extractor.requestedPairs

        const addrSet: Set<string> = new Set()
        let pairsCount = 0
        Array.from(pairs.entries()).forEach(([addr, set]) => {
          addrSet.add(addr)
          Array.from(set.keys()).forEach((addr) => addrSet.add(addr))
          pairsCount += set.size
        })
        const addrArray = Array.from(addrSet.keys())
        const addrMap: Map<string, number> = new Map()
        addrArray.forEach((addr, i) => addrMap.set(addr, i))

        const obj: Record<number, number[]> = {}
        Array.from(pairs.entries()).forEach(([addr, set]) => {
          obj[addrMap.get(addr) as number] = Array.from(set.keys()).map(
            (addr) => addrMap.get(addr) as number,
          )
        })

        lastPairs = {
          tokens: addrArray,
          pairs: obj,
        }
        lastPairsSerializationTime = Date.now()

        logger.info(
          `Requested Pairs serialization: ${pairsCount} pairs ${
            addrArray.length
          } tokens ${Math.round(performance.now() - start)}ms`,
        )
      }

      return lastPairs
    },
    {
      detail: {
        tags: ['Requested Pairs'],
      },
    },
  )
