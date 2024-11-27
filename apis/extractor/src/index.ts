import 'dotenv/config'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init('extractor', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import express, {
  type ErrorRequestHandler,
  type Express,
  type Response,
} from 'express'
import { CPUUsageStatistics } from './cpu-usage-statistics.js'
import extractor from './extractor.js'
import integrations from './handlers/integrations/index.js'
import poolCodesBetween from './handlers/pool-codes-between/index.js'
import poolCodesBin from './handlers/pool-codes-bin/index.js'
import poolCodesForToken from './handlers/pool-codes-for-token/index.js'
import poolCodes from './handlers/pool-codes/index.js'
import requestedPairs from './handlers/requested-pairs/index.js'
import token from './handlers/token/index.js'

import { BASES_TO_CHECK_TRADES_AGAINST } from 'sushi/config'
import poolCodesBetweenBin from './handlers/pool-codes-between-bin/index.js'
import requestStatistics from './request-statistics.js'

const app: Express = express()

// Explicit fail, if start fails
extractor.start(BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID]).catch((err) => {
  logger.error('Failed to start extractor', err)
  return process.exit(1)
})

const cpuUsageStatistics = new CPUUsageStatistics(60_000)
cpuUsageStatistics.start()

app.set('json replacer', (_key: string, value: any) =>
  typeof value === 'bigint' ? value.toString() : value,
)

// RequestHandler creates a separate execution context, so that all
// transactions/spans/breadcrumbs are isolated across requests

app.get('/health', (_, res: Response) => {
  return res.status(extractor.isStarted() ? 200 : 503).send()
})

app.get('/token/:chainId/:address', token)
app.get('/pool-codes/:chainId', poolCodes)
app.get('/pool-codes-bin/:chainId', poolCodesBin)
app.get('/pool-codes-for-token/:chainId/:address', poolCodesForToken)
app.get('/pool-codes-between/:chainId/:addr0/:addr1', poolCodesBetween)
app.get('/pool-codes-between-bin/:addr0/:addr1', poolCodesBetweenBin)
app.get('/requested-pairs/:chainId', requestedPairs)
app.get('/integrations/:chainId', integrations)

// The error handler must be registered before any other error middleware and after all controllers

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Catch bad JSON and other syntax errors
  if (err instanceof SyntaxError) {
    return res.status(400).send({ status: 400, message: err.message }) // Bad request
  }
  logger.error('Extractor request failed', err)
  return res.status(422).send({ status: 422, message: 'Unprocessable content' })
}

app.use(errorHandler)

app.listen(PORT, () => {
  logger.info(`Extractor ${CHAIN_ID} app listening on port ${PORT}`)

  requestStatistics.start()
})

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
