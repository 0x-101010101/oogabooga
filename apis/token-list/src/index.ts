import 'dotenv/config'

import process from 'node:process'
import cors from 'cors'
import express, { type Express, type Response } from 'express'
import { PORT } from './config.js'
import handler from './handlers/tokenList.js'

async function start() {
  const app: Express = express()

  app.use(cors())

  app.get('/health', (_, res: Response) => {
    return res.status(200).send()
  })

  app.get('/', handler)

  app.listen(PORT, () => {
    console.log(`Token List app listening on port ${PORT}`)
  })
}

process.on('SIGTERM', (code) => {
  console.log(`About to exit with code: ${code}`)
})

start()
