import {
  createElysiaCore,
  t,
  tAddress,
  tBigIntInput,
  tEnumNumberLiteral,
} from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  ChainId,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  tLiquidityProvidersAllSchema,
} from '@oogabooga/graph'
import { checkBalances, checkBalancesMaximum } from './balance-check'
import { testSwapSingle } from './checker'
import {
  ACCOUNT,
  BALANCE_MAXIMUM,
  BALANCE_TRACKING_ADDRESSES_BERA,
  BALANCE_TRACKING_ADDRESSES_HYPE,
  BALANCE_TRACKING_MAX_ADDRESSES,
  BALANCE_TRACKING_THRESHOLD_BERA,
  BALANCE_TRACKING_THRESHOLD_HYPE,
  CONFIG,
  getExtractorAPIClient,
  getLiquidCoreTokenTracer,
  getPublicAPIClient,
  getTokenTracer,
  LIQUIDCORE_CLIENT_HYPE,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  swapCheckerSupportedChainId,
} from './config'
import { testGasEstimateSingle } from './gas-checker'
import { testPricesReliability } from './price-checker'

logger.init('swap-checker-api', 'n/a', SENTRY_DSN, SENTRY_ENVIRONMENT)

createElysiaCore({
  logger,
  prefix: '',
})
  .get(
    'swap',
    async ({ status, query }) => {
      const config = CONFIG[query.chainId]
      const publicRouter = getPublicAPIClient(
        query.env === 'production'
          ? config.prodPublicRouter
          : config.devPublicRouter,
      )
      const extractor = getExtractorAPIClient(
        query.env === 'production' ? config.prodExtractor : config.devExtractor,
      )
      const tokenSlotTracer = getTokenTracer(query.chainId)

      const res = await Promise.all(
        config.trades.map((trade) =>
          testSwapSingle(
            config.client,
            publicRouter,
            extractor,
            trade.tokenIn,
            trade.tokenOut,
            trade.amount,
            ACCOUNT,
            query.env === 'production',
            query.chainId,
            tokenSlotTracer,
            query.slippage,
            [],
          ),
        ),
      )

      if (res.every(([success]) => success)) {
        return 'All swaps successful'
      }

      if (res.some(([, msg]) => msg.includes('timed out'))) {
        return status(408, ['Some timeout', res])
      }

      return status(400, ['Some failed', res])
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: tEnumNumberLiteral(swapCheckerSupportedChainId),
        slippage: t.Optional(
          t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        ),
      }),
    },
  )
  .get(
    'swap/single',
    async ({ status, query }) => {
      const config = CONFIG[query.chainId]
      const publicRouter = getPublicAPIClient(
        query.env === 'production'
          ? config.prodPublicRouter
          : config.devPublicRouter,
      )
      const extractor = getExtractorAPIClient(
        query.env === 'production' ? config.prodExtractor : config.devExtractor,
      )

      // Use LiquidCore-specific client and token tracer for HyperEVM when LiquidCore is in liquidityProviders
      const useLiquidCoreClient =
        query.chainId === ChainId.HYPER_EVM &&
        query.liquidityProviders?.includes(
          LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LiquidCore,
        )

      const client = useLiquidCoreClient
        ? LIQUIDCORE_CLIENT_HYPE
        : config.client
      const tokenSlotTracer = useLiquidCoreClient
        ? getLiquidCoreTokenTracer()
        : getTokenTracer(query.chainId)

      logger.debug('[swap/single] RPC selection', {
        chainId: query.chainId,
        liquidityProviders: query.liquidityProviders,
        useLiquidCoreClient,
        rpcUrl: useLiquidCoreClient
          ? 'https://rpc.hyperliquid-testnet.xyz/evm (LiquidCore override)'
          : `default RPC for chain ${query.chainId}`,
      })

      const [success, res] = await testSwapSingle(
        client,
        publicRouter,
        extractor,
        query.tokenIn,
        query.tokenOut,
        query.amount,
        query.sender ?? ACCOUNT,
        query.env === 'production',
        query.chainId,
        tokenSlotTracer,
        query.slippage,
        query.liquidityProviders,
      )

      if (!success) {
        if (res.includes('timed out')) {
          return status(408, ['Swap timeout', res])
        }
        if (query.expectNoWay && res.includes('No way')) {
          return ['Swap expected NoWay', res]
        }
        return status(400, ['Swap failed', res])
      }
      return ['Swap successful', res]
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: tEnumNumberLiteral(swapCheckerSupportedChainId),
        slippage: t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        amount: tBigIntInput(),
        sender: t.Optional(tAddress()),
        liquidityProviders: t.Optional(tLiquidityProvidersAllSchema()),
        expectNoWay: t.Optional(t.BooleanString({ default: false })),
      }),
    },
  )
  .get(
    'gas',
    async ({ status, query }) => {
      const config = CONFIG[query.chainId]
      const router = getPublicAPIClient(
        query.env === 'production'
          ? config.prodPublicRouter
          : config.devPublicRouter,
      )
      const tokenSlotTracer = getTokenTracer(query.chainId)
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
            tokenSlotTracer,
            query.slippage,
            [],
          ),
        ),
      )

      if (res.every(([success]) => success)) {
        return 'All gas estimates successful'
      }
      logger.error(`Gas estimate failed`, undefined, res)
      return status(400, ['Some gas estimates failed', res])
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: tEnumNumberLiteral(swapCheckerSupportedChainId),
        slippage: t.Optional(
          t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        ),
      }),
    },
  )
  .get(
    'gas/single',
    async ({ status, query }) => {
      const config = CONFIG[query.chainId]
      const router = getPublicAPIClient(
        query.env === 'production'
          ? config.prodPublicRouter
          : config.devPublicRouter,
      )
      const tokenSlotTracer = getTokenTracer(query.chainId)
      const [success, res] = await testGasEstimateSingle(
        config.client,
        router,
        query.tokenIn,
        query.tokenOut,
        query.amount,
        query.sender ?? ACCOUNT,
        query.env === 'production',
        tokenSlotTracer,
        query.slippage,
        query.liquidityProviders,
      )

      if (!success) {
        logger.error(`Gas estimate failed`, undefined, res)
        return status(400, ['Swap failed', res])
      }
      return ['Gas estimate successful', res]
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: tEnumNumberLiteral(swapCheckerSupportedChainId),
        slippage: t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        amount: tBigIntInput(),
        sender: t.Optional(tAddress()),
        liquidityProviders: t.Optional(
          t.Array(
            t.Enum(
              Object.values(LIQUIDITY_PROVIDERS_BY_CHAIN).reduce(
                (curr, acc) => {
                  return {
                    ...acc,
                    curr,
                  }
                },
                {},
              ),
            ),
          ),
        ),
      }),
    },
  )
  .get('balances', async ({ status }) => {
    try {
      const [allBalancesBera, insufficientBalancesBera] = await checkBalances(
        CONFIG[ChainId.BERACHAIN].client,
        BALANCE_TRACKING_ADDRESSES_BERA,
        BALANCE_TRACKING_THRESHOLD_BERA,
      )
      const [allBalancesHype, insufficientBalancesHype] = await checkBalances(
        CONFIG[ChainId.HYPER_EVM].client,
        BALANCE_TRACKING_ADDRESSES_HYPE,
        BALANCE_TRACKING_THRESHOLD_HYPE,
      )

      if (
        insufficientBalancesBera.length > 0 ||
        insufficientBalancesHype.length > 0
      ) {
        logger.warning('Insufficient balances found:', {
          insufficientBalancesBera,
          insufficientBalancesHype,
        })
        return status(400, {
          insufficientBalancesBera,
          insufficientBalancesHype,
        })
      }

      return {
        message: 'All accounts have sufficient balance',
        balancesBera: allBalancesBera,
        balancesHype: allBalancesHype,
      }
    } catch (err) {
      logger.error('Error occurred while checking balances:', err)
      return status(500, 'An unexpected error occurred while checking balances')
    }
  })
  .get('balances/max', async ({ status }) => {
    try {
      const [allBalances, exceededBalances] = await checkBalancesMaximum(
        CONFIG[ChainId.BERACHAIN].client,
        BALANCE_TRACKING_MAX_ADDRESSES,
        BALANCE_MAXIMUM,
      )

      if (exceededBalances.length > 0) {
        logger.warning('Balances exceeded maximum threshold:', exceededBalances)
        return status(400, exceededBalances)
      }

      return {
        message: 'All accounts have balance under threshold',
        balances: allBalances,
      }
    } catch (err) {
      logger.error('Error occurred while checking balances:', err)
      return status(500, 'An unexpected error occurred while checking balances')
    }
  })
  /* this endpoint is currently meant to be called only for
  amount 1 in the token in decimals denomination */
  .get(
    'prices',
    async ({ status, query }) => {
      const config = CONFIG[query.chainId]

      const [success, res] = await testPricesReliability(
        config.client,
        getPublicAPIClient(config.prodPublicRouter),
        query.tokenIn,
        query.tokenOut,
        query.amount,
        query.sender ?? ACCOUNT,
        query.env === 'production',
        query.chainId,
        query.slippage,
        query.liquidityProviders,
        query.deviationTolerance,
      )

      if (!success) {
        logger.error(`Price reliability test failed`, undefined, res)
        return status(400, ['Price reliability test failed', res])
      }
      return ['Price reliability test successful', res]
    },
    {
      query: t.Object({
        env: t.UnionEnum(['production', 'development']),
        chainId: tEnumNumberLiteral(swapCheckerSupportedChainId),
        slippage: t.Optional(
          t.Number({ exclusiveMinimum: 0, exclusiveMaximum: 1 }),
        ),
        tokenIn: tAddress(),
        tokenOut: tAddress(),
        amount: tBigIntInput(),
        sender: t.Optional(tAddress()),
        liquidityProviders: t.Optional(tLiquidityProvidersAllSchema()),
        deviationTolerance: t.Optional(
          t.Number({
            exclusiveMinimum: 0,
            exclusiveMaximum: 1,
          }),
        ),
      }),
    },
  )
  .listen(PORT)

logger.info(`Swap checker API started ${PORT}`)
