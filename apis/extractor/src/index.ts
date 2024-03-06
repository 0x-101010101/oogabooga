import 'dotenv/config'

import express, { type Express, type Response } from 'express'
import { CHAIN_ID, PORT } from './config.js'
import { CPUUsageStatistics } from './cpu-usage-statistics.js'
import extractor from './extractor.js'
import poolCodesBetween from './handlers/pool-codes-between/index.js'
import poolCodesForToken from './handlers/pool-codes-for-token/index.js'
import poolCodes from './handlers/pool-codes/index.js'
import requestedPairs from './handlers/requested-pairs/index.js'
import token from './handlers/token/index.js'
import requestStatistics from './request-statistics.js'

const app: Express = express()
console.log('CHAIN_ID', CHAIN_ID)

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
app.get('/pool-codes-for-token/:chainId/:address', poolCodesForToken)
app.get('/pool-codes-between/:chainId/:addr0/:addr1', poolCodesBetween)
app.get('/requested-pairs/:chainId', requestedPairs)

// app.get('/debug-sentry', function mainHandler(req, res) {
//   throw new Error('My first Sentry error!')
// })

// The error handler must be registered before any other error middleware and after all controllers

app.listen(PORT, () => {
  console.log(`Extractor ${CHAIN_ID} app listening on port ${PORT}`)

  requestStatistics.start()
})

process.on('SIGTERM', (code) => {
  console.log(`About to exit with code: ${code}`)
  // if (extractor.isStarted()) {
  //   await extractor.stop()
  // }
})
