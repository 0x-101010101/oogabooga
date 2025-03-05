import { reliableFetch } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { serializePoolsBinary } from '@oogabooga/graph'
import express, {
  type ErrorRequestHandler,
  type Express,
  type Response,
} from 'express'
import {
  BROADCAST_URLS,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  tokenListApi,
} from './config.js'
import extractor from './extractor.js'
import extractorInsights from './handlers/extractor-insights/index.js'
import integrations from './handlers/integrations/index.js'
import poolCodesBetweenBin from './handlers/pool-codes-between-bin/index.js'
import poolCodesBin from './handlers/pool-codes-bin/index.js'
import poolCodesForToken from './handlers/pool-codes-for-token/index.js'
import requestedPairs from './handlers/requested-pairs/index.js'
import token from './handlers/token/index.js'
import { getTokens } from './tokens.js'

export const initApi = async () => {
  const app: Express = express()

  const [err, tokens] = await getTokens(tokenListApi, CHAIN_ID)
  // Explicit fail, if start fails
  if (err) {
    logger.error('Failed to fetch tokens', err)
    return process.exit(1)
  }

  // Explicit fail, if start fails
  extractor.start(tokens).catch((err) => {
    logger.error('Failed to start extractor', err)
    return process.exit(1)
  })

  if (ENABLE_POOL_WATCHING) {
    logger.info('Pool watching enabled')
    const broadcastUrls = BROADCAST_URLS.split(',').map(
      (url) => `${url}/publish/${CHAIN_ID}`,
    )

    extractor.blockEmitter.on('new-block', (blockNumber) => {
      // Don't run if not started yet
      if (!extractor.isStarted()) return

      logger.info(`Emitting block pools: ${blockNumber}`)

      const poolCodes = extractor.getCurrentPoolCodes()
      const gasPrice = extractor.gasPriceProvider.getCurrentGasPrice()

      const poolsBlob = serializePoolsBinary(poolCodes, blockNumber, gasPrice, {
        stateId: 1,
        prevStateId: 0,
      })

      for (const url of broadcastUrls) {
        reliableFetch(
          new Request(url, {
            method: 'POST',
            body: poolsBlob,
          }),
        ).catch((err) =>
          logger.error(
            `Failed to publish pool data ${blockNumber} ${url}`,
            err,
          ),
        )
      }
    })
  } else {
    logger.info('Pool watching disabled')
  }

  app.set('json replacer', (_key: string, value: any) =>
    typeof value === 'bigint' ? value.toString() : value,
  )

  // RequestHandler creates a separate execution context, so that all
  // transactions/spans/breadcrumbs are isolated across requests

  app.get('/health', (_, res: Response) => {
    return res.status(extractor.isStarted() ? 200 : 503).send()
  })

  app.get('/token/:address', token)
  app.get('/pool-codes-bin', poolCodesBin)
  app.get('/pool-codes-for-token/:address', poolCodesForToken)
  app.get('/pool-codes-between-bin/:addr0/:addr1', poolCodesBetweenBin)
  app.get('/requested-pairs', requestedPairs)
  app.get('/integrations', integrations)
  app.get('/extractor-insights', extractorInsights)

  // The error handler must be registered before any other error middleware and after all controllers

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    // Catch bad JSON and other syntax errors
    if (err instanceof SyntaxError) {
      return res.status(400).send({ status: 400, message: err.message }) // Bad request
    }
    logger.error('Extractor request failed', err)
    return res
      .status(422)
      .send({ status: 422, message: 'Unprocessable content' })
  }

  app.use(errorHandler)

  return app
}
