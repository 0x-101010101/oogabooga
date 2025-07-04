import { logger } from '@oogabooga/core/logger'
import { USDT0_ADDRESS } from '@oogabooga/graph'

import {
  CHAIN_ID,
  PRIVATE_KEY,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
import { FeesRelay } from './scripts/FeesRelay'

logger.init(
  'fees-relayer-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const feesRelay: FeesRelay = new FeesRelay({
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  privateKey: PRIVATE_KEY,
  stableToken: USDT0_ADDRESS[CHAIN_ID],
})

feesRelay.start()
