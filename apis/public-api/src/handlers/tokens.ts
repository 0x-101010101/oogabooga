import { tAddress } from '@oogabooga/core'
import { Elysia, t } from '@oogabooga/core/elysia'
import { HONEY_ADDRESS, Native } from 'sushi'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import { zeroAddress } from 'viem'
import { CHAIN_ID } from '~/config'

const tokenListResponse = t.Array(
  t.Object(
    {
      address: tAddress({
        examples: [HONEY_ADDRESS[CHAIN_ID]],
      }),
      name: t.String({
        examples: ['Honey'],
      }),
      symbol: t.String({ examples: ['HONEY'] }),
      decimals: t.Number({ examples: [18] }),
      tokenURI: t.Optional(
        t.String({
          examples: [
            'https://artio-static-asset-public.s3.ap-southeast-1.amazonaws.com/assets/honey.png',
          ],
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
  () => {
    return [
      Native.onChain(CHAIN_ID),
      ...BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID],
    ].map((token) => {
      return {
        name: token.name ?? '',
        symbol: token.symbol ?? '',
        decimals: token.decimals,
        tokenURI: token.tokenURI,
        address: token.isNative ? zeroAddress : token.address,
      }
    })
  },
  {
    response: {
      200: tokenListResponse,
    },
    detail: {
      summary: 'Token List',
      description:
        "Get the list of tokens whitelisted for trading on the Ooga Booga's Smart Order Routing",
    },
  },
)

export default app
