import { safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { BASES_TO_CHECK_TRADES_AGAINST } from '@oogabooga/graph/config'
import { serializePoolsBinary } from '@oogabooga/graph/router'
import { Elysia, t } from 'elysia'
import type { Address } from 'viem'
import { CHAIN_ID } from '../../config'
import { extractor } from '../../extractor'

export const poolCodesbetweenBinary = new Elysia()
  .decorate({
    extractor,
  })
  .get(
    '/pool-codes-between-bin/:addr0/:addr1',
    async ({ params: { addr0, addr1 }, set, status, extractor }) => {
      set.headers['Cache-Control'] = 's-maxage=60'
      const start = performance.now()

      const blockNumber = extractor.logFilter.lastProcessedBlock?.number
      const gasPrice = extractor.gasPriceProvider.getCurrentGasPrice()

      if (!blockNumber) {
        set.status = 400
        return status(400, 'Block number is undefined. Cannot serialize pools.')
      }

      if (!gasPrice) {
        set.status = 401
        return status(401, 'Gas Price is undefined. Cannot serialize pools.')
      }

      const tokenManager = extractor.tokenManager
      let token0 = tokenManager.getKnownToken(addr0 as Address)
      let token1 = tokenManager.getKnownToken(addr1 as Address)

      if (!token0) {
        token0 = await tokenManager.findToken(addr0 as Address)
      }
      if (!token1) {
        token1 = await tokenManager.findToken(addr1 as Address)
      }

      if (!token0 || !token1) {
        set.status = 422
        return status(422, `Unknown token ${token0 ? addr1 : addr0}`)
      }

      const [err, poolCodes] = await safeTry(
        extractor.getPoolCodesBetweenTokenSets(
          BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID],
          [token0, token1],
        ),
      )

      if (err) return status(400, `Failed to get pool codes ${err.message}`)

      extractor.addRequestedPair(token0, token1)
      const serializedPools = serializePoolsBinary(
        poolCodes,
        blockNumber,
        gasPrice,
      )

      logger.info(
        `Pools between ${token0.symbol} and ${token1.symbol}: ${poolCodes.length} pools ${Math.round(
          performance.now() - start,
        )}ms`,
      )

      set.headers['Content-Type'] = 'application/octet-stream'
      return serializedPools
    },
    {
      params: t.Object({
        addr0: t.String(),
        addr1: t.String(),
      }),
      detail: {
        tags: ['Pool Codes Between Binary'],
      },
    },
  )
