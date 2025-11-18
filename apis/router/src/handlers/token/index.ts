import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import type { Type } from '@oogabooga/graph/currency'
import { zeroAddress } from 'viem'
import { RequestStatistics } from '../../RequestStatistics.js'
import { extractorClient } from '../../services.js'

const tokenStatistics = new RequestStatistics('Tokens', 60_000) // update log once per min
tokenStatistics.start()

export const token = new Elysia()
  .decorate({
    extractor: extractorClient,
  })
  .get(
    `/token/v1/:address`,
    async ({ status, set, extractor, params: { address } }) => {
      set.headers['cache-control'] = 's-maxage=3600'

      let token: Type | undefined | Promise<Type | undefined> =
        extractor.getToken(address)
      if (token instanceof Promise) token = await token

      if (token === undefined) {
        tokenStatistics.addUnKnownRequest()
        return status(422, `Unknown token ${address}`)
      }

      tokenStatistics.addKnownRequest()
      return {
        chainId: token.chainId,
        address: token.isNative ? zeroAddress : token.address,
        decimals: token.decimals,
        symbol: token.symbol,
        name: token.name,
      }
    },
    {
      params: t.Object({
        address: tAddress(),
        chainId: t.Numeric({ default: 80094 }),
      }),
    },
  )
