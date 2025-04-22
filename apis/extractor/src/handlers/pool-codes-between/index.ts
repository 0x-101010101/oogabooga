import { safeTry } from '@oogabooga/core'
import { ADDITIONAL_BASES } from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { serializePoolCodesJSON } from '@oogabooga/graph/serializer'
import { Elysia, t } from 'elysia'
import type { Address } from 'viem'
import { CHAIN_ID } from '../../config.js'
import extractor from '../../extractor.js'

export const poolCodesBetween = new Elysia()
  .decorate({
    extractor,
  })
  .get(
    '/pools-between/:addr0/:addr1',
    async ({ params: { chainId, addr0, addr1 }, set, error, extractor }) => {
      set.headers['Cache-Control'] = 's-maxage=60'

      const chainIdNum = Number(chainId)
      if (Number.isNaN(chainId) || chainIdNum !== CHAIN_ID) {
        set.status = 422
        return `Unsupported network ${chainId}`
      }

      const tokenManager = extractor.tokenManager
      const token0 = tokenManager.getKnownToken(addr0 as Address)
      const token1 = tokenManager.getKnownToken(addr1 as Address)

      if (!token0 || !token1) {
        return error(422, `Unknown token ${token0 ? addr0 : addr1}`)
      }

      const additional0: Token[] =
        ADDITIONAL_BASES[CHAIN_ID]?.[token0.wrapped.address] ?? []
      const additional1: Token[] =
        ADDITIONAL_BASES[CHAIN_ID]?.[token1.wrapped.address] ?? []
      const [err, pools] = await safeTry(
        extractor.getPoolCodesBetweenTokenSets(
          [token0, ...additional0],
          [token1, ...additional1],
        ),
      )

      if (err)
        return error(400, `error fetching extractor pools ${err.message}`)
      return serializePoolCodesJSON(pools)
    },
    {
      params: t.Object({
        chainId: t.String(),
        addr0: t.String(),
        addr1: t.String(),
      }),
      detail: {
        tags: ['Pool Codes'],
      },
    },
  )
