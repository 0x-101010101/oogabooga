import { logger } from '@oogabooga/core/logger'
import { Elysia } from 'elysia'
import { CHAIN_ID, REQUESTED_PAIRS_SERIALIZATION_INTERVAL } from '../../config'
import { extractor } from '../../extractor'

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
        for (const [addr, set] of pairs.entries()) {
          addrSet.add(addr)
          for (const addr of set.keys()) {
            addrSet.add(addr)
          }
          pairsCount += set.size
        }
        const addrArray = Array.from(addrSet.keys())
        const addrMap: Map<string, number> = new Map()
        for (let i = 0; i < addrArray.length; i++) {
          addrMap.set(addrArray[i], i)
        }

        const obj: Record<number, number[]> = {}
        for (const [addr, set] of pairs.entries()) {
          obj[addrMap.get(addr) as number] = Array.from(set.keys()).map(
            (addr) => addrMap.get(addr) as number,
          )
        }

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
