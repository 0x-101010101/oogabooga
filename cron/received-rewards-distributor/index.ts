import { logger } from '@oogabooga/core/logger'
import { OOGA_ADDRESS, USDT0_ADDRESS } from '@oogabooga/graph'

import { PRIVATE_KEY, RPC_URL, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { ReceivedRewardsDistributor } from './scripts/Distribute'

// buybacks happen only on Berachain
const CHAIN_ID = 80094

logger.init(
  'received-rewards-distributor-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const receivedRewardsDistributor: ReceivedRewardsDistributor =
  new ReceivedRewardsDistributor({
    chainId: CHAIN_ID,
    oogaToken: OOGA_ADDRESS[CHAIN_ID],
    rpcUrl: RPC_URL,
    privateKey: PRIVATE_KEY,
    stableToken: USDT0_ADDRESS[CHAIN_ID],
  })

receivedRewardsDistributor.start()
