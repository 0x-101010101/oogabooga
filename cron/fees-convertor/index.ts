import { logger } from '@oogabooga/core/logger'
import { createDb } from '@oogabooga/database'
import {
  CHAIN_ID,
  DATABASE_URL,
  ONLY_STABLE,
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
let feesConvertor: FeesConvertor

if (ONLY_STABLE) {
  feesConvertor = new OnlyStableFeesConvertor(
    db,
    CHAIN_ID,
    RPC_URL,
    PRIVATE_KEY,
  )
} else {
  feesConvertor = new FeesConvertor(db, CHAIN_ID, RPC_URL, PRIVATE_KEY)
}

feesConvertor.start()
