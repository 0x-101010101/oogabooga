import { logger } from '@oogabooga/utils'
import { Elysia, t } from 'elysia'
import type { Address } from 'viem'
import { priceProvider, routerProvider } from '~/providers'
import { tAddress } from '~/utils'

const priceApi = new Elysia({
  prefix: '/price',
  tags: ['Price'],
})
  .decorate({
    client: routerProvider.publicClient,
  })
  .get(
    '',
    async ({ query, error }) => {
      let { currency } = query
      if (!currency) currency = 'USD'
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
        logger.info('Issues computing the price object', e)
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
        summary: 'Price API',
        description: 'Get the computed price of tokens on the specified chain',
      },
    },
  )

export default priceApi
