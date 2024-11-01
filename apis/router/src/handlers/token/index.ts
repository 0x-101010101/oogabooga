import { tAddress } from '@oogabooga/core'
import { Elysia, t } from '@oogabooga/core/elysia'
import type { Type } from 'sushi/currency'
import { zeroAddress } from 'viem'
import { RequestStatistics } from '../../RequestStatistics.js'
import { CHAIN_ID } from '../../config.js'
import { routerProvider } from '../../services.js'

const tokenStatistics = new RequestStatistics('Tokens', 60_000) // update log once per min
tokenStatistics.start()

export const token = new Elysia()
  .decorate({
    extractor: routerProvider.extractorClient,
  })
  .get(
    `/token/v1/:chainId/:address`,
    async ({ error, set, extractor, params: { address, chainId } }) => {
      set.headers['cache-control'] = 's-maxage=3600'

      if (chainId !== CHAIN_ID) {
        return error(400, `Invalid chainId: ${chainId}`)
      }

      let token: Type | undefined | Promise<Type | undefined> =
        extractor.getToken(address)
      if (token instanceof Promise) token = await token

      if (token === undefined) {
        tokenStatistics.addUnKnownRequest()
        return error(422, `Unknown token ${address}`)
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
        chainId: t.Numeric({ default: 80084 }),
      }),
    },
  )
