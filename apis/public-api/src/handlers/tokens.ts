import { Elysia, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { HONEY_ADDRESS } from '@oogabooga/graph'
import { CHAIN_ID, tokenListApi } from '~/config'

const tokenListResponse = t.Array(
  t.Object(
    {
      address: tAddress({
        example: HONEY_ADDRESS[CHAIN_ID],
      }),
      name: t.String({
        example: 'Honey',
      }),
      symbol: t.String({ example: 'HONEY' }),
      decimals: t.Number({ example: 18 }),
      tokenURI: t.Optional(
        t.String({
          example:
            'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png',
        }),
      ),
    },
    { title: 'Token' },
  ),
)

const app = new Elysia({
  prefix: '/tokens',
  tags: ['Tokens'],
}).get(
  '',
  async ({ error }) => {
    const { data: tokens, error: tokenErr } = await tokenListApi[
      'token-list'
    ].tokens.get({
      $query: {
        chainId: CHAIN_ID.toString(),
      },
    })
    if (!tokens) {
      logger.error('Token list not found', tokenErr)
      return error(500, 'Token list unavailable')
    }

    return tokens.map((token) => {
      return {
        name: token.name ?? '',
        symbol: token.symbol ?? '',
        decimals: token.decimals,
        tokenURI: token.tokenURI,
        address: token.address,
      }
    })
  },
  {
    response: {
      200: tokenListResponse,
      500: t.String(),
    },
    detail: {
      summary: 'Token List',
      description:
        "Get the list of tokens for trading on the Ooga Booga's Smart Order Routing",
    },
  },
)

export default app
