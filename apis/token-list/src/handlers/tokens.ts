import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { ChainId } from 'sushi/chain'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import { Native } from 'sushi/currency'
import z from 'zod'

const supportedTokenListChainIds = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const

type SupportedTokenListChainIds = (typeof supportedTokenListChainIds)[number]

export const isSupportedChainId = (
  chainId: number,
): chainId is SupportedTokenListChainIds =>
  supportedTokenListChainIds.includes(chainId as SupportedTokenListChainIds)

const app = new Hono()

app.get(
  '',
  zValidator(
    'query',
    z.object({
      chainId: z
        .number({ coerce: true })
        .int()
        .positive()
        .default(ChainId.BERACHAIN_ARTIO),
    }),
  ),
  (c) => {
    c.header('Cache-Control', 's-maxage=900, stale-while-revalidate=86400')
    const { chainId } = c.req.valid('query')

    if (!isSupportedChainId(chainId)) {
      return c.json(
        {
          error: 'INVALID_CHAIN_ID',
          message: `Invalid chain ID ${chainId} provided.`,
        },
        422,
      )
    }

    return c.json([
      Native.onChain(chainId),
      ...BASES_TO_CHECK_TRADES_AGAINST[chainId],
    ])
  },
)

export default app
