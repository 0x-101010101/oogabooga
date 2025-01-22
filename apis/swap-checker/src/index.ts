import { createElysiaCore, t } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { testSwap } from './checker'
import {
  ACCOUNT,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  TRADES,
  client,
} from './config'

logger.init(
  'swap-checker-api',
  client.chain.id.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

createElysiaCore({
  logger,
  port: PORT,
  prefix: '',
}).get(
  'swap',
  async ({ error, query }) => {
    const res = await Promise.all(
      TRADES.map((trade) =>
        testSwap(
          trade.tokenIn,
          trade.tokenOut,
          trade.amount,
          ACCOUNT,
          query.env === 'production',
          query.slippage,
        ),
      ),
    )
    if (res.every((x) => x)) {
      return 'All swaps successful'
    } else {
      return error(400, 'Some failed')
    }
  },
  {
    query: t.Object({
      env: t.UnionEnum(['production', 'development']),
      slippage: t.Optional(
        t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
      ),
    }),
  },
)
