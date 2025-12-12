import {
  Elysia,
  otelPlugin,
  SpanStatusCode,
  t,
  tEnumNumberLiteral,
  trace,
} from '@oogabooga/core/elysia'
import { Native } from '@oogabooga/graph'
import { TOKEN_LIST_SUPPORTED_CHAIN_IDS } from '@oogabooga/tokens'
import { getAddress } from 'viem'
import { DEFAULT_CHAIN_ID, tokenService } from '../config'

const tracer = trace.getTracer('token-list')

const tokenListQuerySchema = t.Object({
  chainId: t.Optional(
    tEnumNumberLiteral(TOKEN_LIST_SUPPORTED_CHAIN_IDS, DEFAULT_CHAIN_ID),
  ),
})

export const tokens = new Elysia().use(otelPlugin).get(
  '/tokens',
  async ({ set, query: { chainId = DEFAULT_CHAIN_ID }, withOtelContext }) => {
    set.headers['cache-control'] = 'no-store, s-maxage=30'

    // Run all spans within the request's trace context
    return withOtelContext(async () => {
      // Span for database query
      const tokens = await tracer.startActiveSpan(
        'db.getTokens',
        {
          attributes: {
            'db.system': 'postgresql',
            'db.operation': 'SELECT',
            'token.chainId': chainId,
          },
        },
        async (dbSpan) => {
          try {
            const result = await tokenService
              .getTokens(chainId)
              .then((tokens) => tokens.map((t) => ({ ...t, isNative: false })))

            dbSpan.setAttribute('db.result.count', result.length)
            dbSpan.setStatus({ code: SpanStatusCode.OK })
            return result
          } catch (error) {
            dbSpan.setStatus({
              code: SpanStatusCode.ERROR,
              message: error instanceof Error ? error.message : 'Unknown error',
            })
            throw error
          } finally {
            dbSpan.end()
          }
        },
      )

      // Span for token transformation
      return tracer.startActiveSpan(
        'transform.tokens',
        {
          attributes: {
            'transform.input_count': tokens.length + 1, // +1 for native token
          },
        },
        (transformSpan) => {
          const combinedTokens = [
            { ...Native.onChain(chainId), onTwap: false },
            ...tokens,
          ]

          const result = combinedTokens.map((token) => ({
            decimals: token.decimals,
            symbol: token.symbol,
            name: token.name,
            isNative: token.isNative,
            tokenURI: token.tokenURI,
            address: getAddress(token.address),
            tags: token.tags,
            onTwap: token.onTwap,
          }))

          transformSpan.setAttribute('transform.output_count', result.length)
          transformSpan.setStatus({ code: SpanStatusCode.OK })
          transformSpan.end()

          return result
        },
      )
    })
  },
  { query: tokenListQuerySchema },
)
