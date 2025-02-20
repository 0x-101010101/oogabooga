import { logger } from '@oogabooga/core/logger'
import { createDb } from '@oogabooga/database'
import { USDC_ADDRESS } from '@oogabooga/graph'
import { createPonderDb } from '@oogabooga/ponder'
import {
  CHAIN_ID,
  DATABASE_URL,
  ONLY_STABLE,
  PONDER_DATABASE_URL,
  PRIVATE_KEY,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
import { FeesConvertor } from './scripts/FeesConvertor'
import { OnlyStableFeesConvertor } from './scripts/OnlyStableFeesConvertor'

logger.init(
  'fees-convertor-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const db = createDb(DATABASE_URL)
const ponderDb = createPonderDb(PONDER_DATABASE_URL)
let feesConvertor: FeesConvertor

if (ONLY_STABLE) {
  feesConvertor = new OnlyStableFeesConvertor(
    db,
    ponderDb,
    CHAIN_ID,
    RPC_URL,
    PRIVATE_KEY,
    USDC_ADDRESS[CHAIN_ID],
  )
} else {
  feesConvertor = new FeesConvertor(
    db,
    ponderDb,
    CHAIN_ID,
    RPC_URL,
    PRIVATE_KEY,
    USDC_ADDRESS[CHAIN_ID],
  )
}

feesConvertor.start()
