import { logger } from '@oogabooga/core/logger'
import { USDT0_ADDRESS } from '@oogabooga/graph'

import {
  DESTINATION_TOKEN,
  PRIVATE_KEY,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  VOLUMIZER_ADDRESS,
} from './config'
import { Volumizer } from './scripts/Volumizer'

// buybacks happen only on Berachain
const CHAIN_ID = 999

logger.init(
  'stablecoin-volumizer-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const volumizer: Volumizer = new Volumizer({
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  privateKey: PRIVATE_KEY,
  stableToken: USDT0_ADDRESS[CHAIN_ID],
  destinationStableToken: DESTINATION_TOKEN,
  volumizer: VOLUMIZER_ADDRESS,
})

volumizer.start()
