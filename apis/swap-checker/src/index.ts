import {
  createElysiaCore,
  t,
  tAddress,
  tBigIntInput,
} from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { LiquidityProviders } from '@oogabooga/graph/router'
import { testSwapSingle } from './checker'
import {
  ACCOUNT,
  CONFIG,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  getRouterAPIClient,
} from './config'
import { testGasEstimateSingle } from './gas-checker'

logger.init('swap-checker-api', 'n/a', SENTRY_DSN, SENTRY_ENVIRONMENT)

createElysiaCore({
  logger,
  prefix: '',
})
  .get(
    'swap',
    async ({ error, query }) => {
      const config = CONFIG[query.chainId]
      const router = getRouterAPIClient(
        query.env === 'production' ? config.prodRouter : config.devRouter,
      )
      const res = await Promise.all(
        config.trades.map((trade) =>
          testSwapSingle(
            config.client,
            router,
            trade.tokenIn,
            trade.tokenOut,
            trade.amount,
            ACCOUNT,
            query.env === 'production',
            query.chainId,
            query.slippage,
            [],
          ),
        ),
      )
      if (res.every(([success]) => success)) {
        return 'All swaps successful'
      } else {
        return error(400, ['Some failed', res])
      }
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: t.UnionEnum([
          // '80000',
          // '80084',
          '80094',
        ]),
        slippage: t.Optional(
          t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        ),
      }),
    },
  )
  .get(
    'swap/single',
    async ({ error, query }) => {
      const config = CONFIG[query.chainId]
      const router = getRouterAPIClient(
        query.env === 'production' ? config.prodRouter : config.devRouter,
      )
      const [success, res] = await testSwapSingle(
        config.client,
        router,
        query.tokenIn,
        query.tokenOut,
        query.amount,
        query.sender ?? ACCOUNT,
        query.env === 'production',
        query.chainId,
        query.slippage,
        query.liquidityProviders,
      )
      return success
        ? ['Swap successful', res]
        : error(400, ['Swap failed', res])
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: t.UnionEnum([
          // '80000',
          // '80084',
          '80094',
        ]),
        slippage: t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        amount: tBigIntInput(),
        sender: t.Optional(tAddress()),
        liquidityProviders: t.Optional(t.Array(t.Enum(LiquidityProviders))),
      }),
    },
  )
  .get(
    'gas',
    async ({ error, query }) => {
      const config = CONFIG[query.chainId]
      const router = getRouterAPIClient(
        query.env === 'production' ? config.prodRouter : config.devRouter,
      )
      const res = await Promise.all(
        config.trades.map((trade) =>
          testGasEstimateSingle(
            config.client,
            router,
            trade.tokenIn,
            trade.tokenOut,
            trade.amount,
            ACCOUNT,
            query.env === 'production',
            query.slippage,
            [],
          ),
        ),
      )
      if (res.every(([success]) => success)) {
        return 'All gas estimates successful'
      } else {
        return error(400, ['Some gas estimates failed', res])
      }
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: t.UnionEnum([
          // '80000',
          // '80084',
          '80094',
        ]),
        slippage: t.Optional(
          t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        ),
      }),
    },
  )
  .get(
    'gas/single',
    async ({ error, query }) => {
      const config = CONFIG[query.chainId]
      const router = getRouterAPIClient(
        query.env === 'production' ? config.prodRouter : config.devRouter,
      )
      const [success, res] = await testGasEstimateSingle(
        config.client,
        router,
        query.tokenIn,
        query.tokenOut,
        query.amount,
        query.sender ?? ACCOUNT,
        query.env === 'production',
        query.slippage,
        query.liquidityProviders,
      )
      return success
        ? ['Gas estimate successful', res]
        : error(400, ['Gas estimate failed', res])
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: t.UnionEnum([
          // '80000',
          // '80084',
          '80094',
        ]),
        slippage: t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        amount: tBigIntInput(),
        sender: t.Optional(tAddress()),
        liquidityProviders: t.Optional(t.Array(t.Enum(LiquidityProviders))),
      }),
    },
  )
  .listen(PORT)

logger.info(`Swap checker API started ${PORT}`)
