import 'dotenv/config'

import process from 'node:process'
import { ExtractorClient, RouterProvider } from '@oogabooga/router'
import { captureConsoleIntegration } from '@sentry/integrations'
import * as Sentry from '@sentry/node'
import cors from 'cors'
import express, { type Express, type Response } from 'express'
import { ChainId } from 'sushi/chain'
import { PublicClientConfigChainIds } from 'sushi/config'
import swapRequestStatistics from './SwapRequestStatistics.js'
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
import { CPUUsageStatistics } from './cpu-usage-statistics.js'
import { priceByAddressHandler, pricesHandler } from './handlers/price/index.js'
import { swapV4 } from './handlers/swap/index.js'
import tokenHandler from './handlers/token/index.js'
import { updatePrices } from './prices.js'

export let extractorClient: ExtractorClient | undefined

async function start() {
  const app: Express = express()

  const routerProvider = new RouterProvider(
    CHAIN_ID as PublicClientConfigChainIds,
    EXTRACTOR_SERVER as string,
    POOL_UPDATE_INTERVAL(CHAIN_ID as ChainId),
    REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID as ChainId),
    RPC_URL,
    GAS_PRICE_UPDATE_INTERVAL,
  )
  extractorClient = routerProvider.extractorClient
  if (
    ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
    ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
  )
    updatePrices(routerProvider.extractorClient)
  // client.on('firstPoolsUpdate', () =>{
  //   updatePrices(client)
  // })

  routerProvider.start()
  swapRequestStatistics.start()

  Sentry.init({
    serverName: `router-${CHAIN_ID}`,
    dsn: SENTRY_DSN,
    environment: SENTRY_ENVIRONMENT,
    integrations: [
      // enable HTTP calls tracing
      new Sentry.Integrations.Http({
        tracing: true,
      }),
      // enable Express.js middleware tracing
      new Sentry.Integrations.Express({
        app,
      }),
      captureConsoleIntegration({
        levels: ['error', 'warn'],
      }),
    ],
    // Performance Monitoring
    tracesSampleRate: 0.1, // Capture 10% of the transactions, reduce in production!,
  })

  // RequestHandler creates a separate execution context, so that all
  // transactions/spans/breadcrumbs are isolated across requests
  app.use(Sentry.Handlers.requestHandler())
  // TracingHandler creates a trace for every incoming request
  app.use(Sentry.Handlers.tracingHandler())
  app.use(express.json())

  app.use(cors())

  const cpuUsageStatistics = new CPUUsageStatistics(60_000)
  cpuUsageStatistics.start()

  app.get('/200', (_, res: Response) => {
    return res.status(200).end()
  })

  app.get('/health', (_, res: Response) => {
    return res.status(routerProvider.ready ? 200 : 503).send()
  })

  app.post(`/swap/v4/${CHAIN_ID}`, (req, res) => {
    return swapV4(routerProvider)(req, res)
  })

  app.get(
    `/token/v1/${CHAIN_ID}/:address`,
    tokenHandler(routerProvider.extractorClient),
  )

  app.get(`/price/v1/${CHAIN_ID}`, pricesHandler)
  app.get(`/price/v1/${CHAIN_ID}/:address`, priceByAddressHandler)

  // The error handler must be registered before any other error middleware and after all controllers

  app.listen(PORT, () => {
    console.log(`Router ${CHAIN_ID} app listening on port ${PORT}`)
  })
}

process.on('SIGTERM', (code) => {
  console.log(`About to exit with code: ${code}`)
})

start()
