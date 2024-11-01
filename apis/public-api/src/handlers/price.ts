import { tAddress } from '@oogabooga/core'
import { Elysia, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import { priceProvider } from '~/providers'

const priceApi = new Elysia({
  prefix: '/prices',
  tags: ['Price API'],
})
  .decorate({
    priceProvider,
  })
  .get(
    '',
    async ({ query: { currency = 'USD' }, error, priceProvider }) => {
      try {
        const prices = priceProvider.prices[currency]
        return Object.entries(prices).map<{
          address: Address
          price: number
        }>(([address, price]) => ({
          address: address as Address,
          price,
        }))
      } catch (e) {
        logger.error('Issues computing the price object', e)
        if (e instanceof Error) {
          return error(422, e.message)
        }
        return error(422, 'Unknown error')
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
              examples: ['USD'],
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
        description: 'Get the computed price of the whitelisted tokens',
        tags: ['Price API'],
      },
    },
  )

export default priceApi
