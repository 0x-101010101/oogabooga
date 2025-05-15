import { logger } from '@oogabooga/core/logger'
import { USDC_ADDRESS } from '@oogabooga/graph'
import { createPonderDb } from '@oogabooga/ponder'
import { PONDER_SCHEMA_ID } from '../../apis/indexer/src/config'
import {
  CHAIN_ID,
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

const ponderDb = createPonderDb(PONDER_DATABASE_URL, PONDER_SCHEMA_ID)
let feesConvertor: FeesConvertor

if (ONLY_STABLE) {
  feesConvertor = new OnlyStableFeesConvertor(
    ponderDb,
    CHAIN_ID,
    RPC_URL,
    PRIVATE_KEY,
    USDC_ADDRESS[CHAIN_ID],
  )
} else {
  feesConvertor = new FeesConvertor(
    ponderDb,
    CHAIN_ID,
    RPC_URL,
    PRIVATE_KEY,
    USDC_ADDRESS[CHAIN_ID],
  )
}

feesConvertor.start()
