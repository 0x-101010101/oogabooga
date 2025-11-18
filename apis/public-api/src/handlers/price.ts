import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { Native, WNATIVE_ADDRESS } from '@oogabooga/graph'
import type { Address } from 'viem'
import { CHAIN_ID } from '../config'
import { priceProvider } from '../providers'

const priceApi = new Elysia({
  prefix: '/prices',
  tags: ['Price API'],
})
  .decorate({
    priceProvider,
  })
  .get(
    '',
    async ({ query: { currency = 'USD' }, status, priceProvider, set }) => {
      set.headers['cache-control'] = 'no-cache'

      try {
        const prices = priceProvider.prices[currency]

        // Inject bera as zeroaddress on prices if it exists
        const beraPrice =
          prices[WNATIVE_ADDRESS[CHAIN_ID].toLowerCase() as Address]
        const beraPriceEntry = beraPrice
          ? ([[Native.onChain(CHAIN_ID).address, beraPrice]] as const)
          : []

        return [...beraPriceEntry, ...Object.entries(prices)].map(
          ([address, price]) => ({
            address: address as Address,
            price,
          }),
        )
      } catch (e) {
        logger.error('Issues computing the price object', e)
        if (e instanceof Error) {
          return status(422, e.message)
        }
        return status(422, 'Unknown error')
      }
    },
    {
      query: t.Optional(
        t.Object({
          currency: t.Enum(
            {
              USD: 'USD',
              NATIVE: 'NATIVE',
            },
            {
              example: 'USD',
              default: 'USD',
            },
          ),
        }),
      ),
      response: {
        200: t.Array(
          t.Object({
            address: tAddress(),
            price: t.Number(),
          }),
        ),
        422: t.String(),
      },
      detail: {
        summary: 'Token Prices',
        description:
          'Get the computed price of the whitelisted tokens, the native token BERA is represented as the zero address',
        tags: ['Price API'],
      },
    },
  )

export default priceApi
