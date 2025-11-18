import { safeTry } from '@oogabooga/core'
import { tAddress } from '@oogabooga/core/elysia'
import type { Token } from '@oogabooga/graph/currency'
import { Elysia, t } from 'elysia'
import type { Address } from 'viem'
import { extractor } from '../../extractor'

export const token = new Elysia().get(
  '/token/:address',
  async ({ params: { address }, set, status }) => {
    set.headers['Cache-Control'] = 's-maxage=3600'

    const tokenManager = extractor.tokenManager
    let token: Token | undefined = tokenManager.getKnownToken(
      address as Address,
    )
    if (token === undefined) {
      const [err, tokenRes] = await safeTry(
        tokenManager.findToken(address as Address),
      )

      if (err) return status(400, `Error fetching token ${err.message}`)
      token = tokenRes
    }

    if (token) {
      return {
        chainId: token.chainId,
        address: token.address,
        decimals: token.decimals,
        symbol: token.symbol,
        name: token.name,
      }
    } else {
      return status(422, `Unknown token ${address}`)
    }
  },
  {
    params: t.Object({
      address: tAddress(),
    }),
  },
)
