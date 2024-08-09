import 'dotenv/config'
import { logger } from '@oogabooga/utils'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  GAS_PRICE_UPDATE_INTERVAL,
  POOL_UPDATE_INTERVAL,
  PORT,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  ROUTER_CONFIG,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config.js'
logger.init('router-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import process from 'node:process'
import {
  type ExtractorClient,
  PriceProvider,
  RouterProvider,
} from '@oogabooga/router'
import cors from 'cors'
import express, {
  type Express,
  type Response,
  type ErrorRequestHandler,
} from 'express'
import type { ChainId } from 'sushi/chain'
import type { PublicClientConfigChainIds } from 'sushi/config'
import swapRequestStatistics from './SwapRequestStatistics.js'
import { CPUUsageStatistics } from './cpu-usage-statistics.js'
import { liquidityProviders } from './handlers/liquidityProviders/index.js'
import { priceByAddressHandler, pricesHandler } from './handlers/price/index.js'
import { swapOB } from './handlers/swap-ob/index.js'
import { swapV4 } from './handlers/swap/index.js'
import tokenHandler from './handlers/token/index.js'

export let extractorClient: ExtractorClient | undefined

const app: Express = express()

async function start() {
  const routerProvider = new RouterProvider(
    CHAIN_ID as PublicClientConfigChainIds,
    EXTRACTOR_SERVER as string,
    POOL_UPDATE_INTERVAL(CHAIN_ID as ChainId),
    REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID as ChainId),
    RPC_URL,
    GAS_PRICE_UPDATE_INTERVAL,
  )
  extractorClient = routerProvider.extractorClient
  const priceProvider = new PriceProvider(
    routerProvider.extractorClient,
    ROUTER_CONFIG[CHAIN_ID],
  )
  if (
    ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
    ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
  )
    priceProvider.updatePriceForAllBase()

  await routerProvider.start()
  swapRequestStatistics.start()

  app.use(express.json())

  app.use(cors({ origin: '*' }))

  const cpuUsageStatistics = new CPUUsageStatistics(60_000)
  cpuUsageStatistics.start()

  app.get('/200', (_, res: Response) => {
    return res.status(200).end()
  })

  app.get('/health', (_, res: Response) => {
    return res.status(routerProvider.ready ? 200 : 503).send()
  })

  app.get(`/liquidity-providers`, liquidityProviders(routerProvider))

  app.post(`/swap/v4/${CHAIN_ID}`, swapV4(routerProvider))

  app.post(`/swap/v1/${CHAIN_ID}`, swapOB(routerProvider, true))

  app.get(`/swap/v1/${CHAIN_ID}`, swapOB(routerProvider))

  app.get(
    `/token/v1/${CHAIN_ID}/:address`,
    tokenHandler(routerProvider.extractorClient),
  )

  app.get(`/price/v1/${CHAIN_ID}`, pricesHandler(priceProvider))
  app.get(
    `/price/v1/${CHAIN_ID}/:address`,
    priceByAddressHandler(priceProvider),
  )

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    // Catch bad JSON and other syntax errors
    if (err instanceof SyntaxError) {
      return res.status(400).send({ status: 400, message: err.message }) // Bad request
    }
    logger.error(err)
    return res
      .status(422)
      .send({ status: 422, message: 'Unprocessable content' })
  }

  app.use(errorHandler)

  app.listen(PORT, () => {
    logger.info(`Router ${CHAIN_ID} app listening on port ${PORT}`)
  })
}

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})

start()
