import { logger } from '@oogabooga/core/logger'
import { OOGA_ADDRESS, USDC_ADDRESS, USDT0_ADDRESS } from '@oogabooga/graph'
import { createPonderDb } from '@oogabooga/ponder'
import {
  CHAIN_ID,
  PONDER_DATABASE_URL,
  PONDER_SCHEMA_ID,
  PRIVATE_KEY,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
import { FeesConvertor } from './scripts/FeesConvertor'

logger.init(
  'fees-convertor-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const ponderDb = createPonderDb(PONDER_DATABASE_URL, PONDER_SCHEMA_ID)

const feesConvertor: FeesConvertor = new FeesConvertor({
  oogaTokenAddress: Object.keys(OOGA_ADDRESS).includes(CHAIN_ID.toString())
    ? OOGA_ADDRESS[CHAIN_ID as keyof typeof OOGA_ADDRESS]
    : null,
  ponderDb: ponderDb,
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  privateKey: PRIVATE_KEY,
  usdcAddress: Object.keys(USDC_ADDRESS).includes(CHAIN_ID.toString())
    ? USDC_ADDRESS[CHAIN_ID as keyof typeof USDC_ADDRESS]
    : null,
  usdtAddress: Object.keys(USDT0_ADDRESS).includes(CHAIN_ID.toString())
    ? USDT0_ADDRESS[CHAIN_ID as keyof typeof USDT0_ADDRESS]
    : null,
})

feesConvertor.start()
