import { Elysia, t } from 'elysia'
import { ChainId, Native } from 'sushi'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import { CHAIN_ID } from '~/config'

const app = new Elysia({
  prefix: '/tokens',
  tags: ['Tokens'],
}).get(
  '',
  () => {
    return [
      Native.onChain(ChainId.BERACHAIN_ARTIO),
      ...BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID],
    ].map((token) => {
      return {
        name: token.name,
        symbol: token.symbol,
        decimals: token.decimals,
        tokenURI: token.tokenURI,
        address: token.isNative
          ? '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
          : token.address,
      }
    })
  },
  {
    response: {
      200: t.Array(
        t.Object({
          address: t.String({
            examples: ['0x7EeCA4205fF31f947EdBd49195a7A88E6A91161B'],
          }),
          name: t.Optional(
            t.String({
              examples: ['Honey'],
            }),
          ),
          symbol: t.Optional(t.String({ examples: ['HONEY'] })),
          decimals: t.Number({ examples: [18] }),
          tokenURI: t.Optional(
            t.String({
              examples: [
                'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png',
              ],
            }),
          ),
        }),
      ),
    },
    detail: {
      summary: 'Get Tokens',
      description: 'Get tokens available to trade on Ooga Booga Router',
    },
  },
)

export default app
