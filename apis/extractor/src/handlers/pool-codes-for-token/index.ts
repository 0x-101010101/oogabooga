import { safeTry } from '@oogabooga/core'
import {
  ADDITIONAL_BASES,
  BASES_TO_CHECK_TRADES_AGAINST,
} from '@oogabooga/graph/config'
import type { Token } from '@oogabooga/graph/currency'
import { serializePoolCodesJSON } from '@oogabooga/graph/serializer'
import { Elysia, t } from 'elysia'
import type { Address } from 'viem'
import { CHAIN_ID } from '../../config.js'
import extractor from '../../extractor.js'

export const poolCodesForToken = new Elysia()
  .decorate({
    extractor,
  })
  .get(
    'pool-codes-for-token/:address/:chainId',
    async ({ params: { chainId, address }, set, error, extractor }) => {
      set.headers['Cache-Control'] = 's-maxage=60'

      if (Number.isNaN(chainId) || chainId !== CHAIN_ID) {
        set.status = 422
        return `Unsupported network ${chainId}`
      }

      const tokenManager = extractor.tokenManager
      let token: Token | undefined = tokenManager.getKnownToken(
        address as Address,
      )

      if (token === undefined) {
        const [err, tokenRes] = await safeTry(
          tokenManager.findToken(address as Address),
        )
        if (err) {
          return error(400, `Error fetching token ${err.message}`)
        }
        token = tokenRes
        if (token) {
          tokenManager.addToken(token)
        }
      }

      if (token) {
        const common = BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID] ?? []
        const additional =
          ADDITIONAL_BASES[CHAIN_ID]?.[token.wrapped.address] ?? []
        const tokens = Array.from(new Set([...common, ...additional]))

        const [err, pools] = await safeTry(
          extractor.getPoolCodesBetweenTokenSets(tokens, [token]),
        )
        if (err) {
          return error(400, `Error fetching pool codes: ${err.message}`)
        }
        return serializePoolCodesJSON(pools)
      }
      return error(422, `Unknown token ${address}`)
    },
    {
      params: t.Object({
        chainId: t.Number(),
        address: t.String(),
      }),
      detail: {
        tags: ['Pool Codes For Token'],
      },
    },
  )
