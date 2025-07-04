import { getSourceChainConfig } from '@oogabooga/config-manager'
import { OOGA_REWARDS_ABI } from '@oogabooga/config-manager/abi/oogaRewardsAbi'
import { getAccount, getPublicClient, getWalletClient } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  NODE_ENV,
  PRIVATE_KEY,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'

logger.init(
  'update-rewards-info-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const updateRewardsInfo = async () => {
  const account = getAccount(PRIVATE_KEY)
  logger.info(`Account set to ${account.address}`)
  const walletClient = getWalletClient(CHAIN_ID, RPC_URL, PRIVATE_KEY)
  const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
  const { oogaRewardsAddress, oogaTokenAddress } = getSourceChainConfig(
    CHAIN_ID,
    NODE_ENV,
  )

  const currentTimestamp = Math.floor(Date.now() / 1_000)

  const [, , , , , lastUpdateTime] = await publicClient.readContract({
    account,
    address: oogaRewardsAddress,
    abi: OOGA_REWARDS_ABI,
    functionName: 'rewardsInfo',
    args: [oogaTokenAddress],
  })

  if (currentTimestamp - Number(lastUpdateTime) <= 3_600n) {
    logger.info('Skipping rewards timestamp update')

    return
  }

  const { request } = await publicClient.simulateContract({
    account,
    address: oogaRewardsAddress,
    abi: OOGA_REWARDS_ABI,
    functionName: 'updateRewardsInfo',
    args: [oogaTokenAddress],
  })

  const hash = await walletClient.writeContract(request)

  const { status } = await publicClient.waitForTransactionReceipt({ hash })

  logger.info(`Transaction ${hash} has been mined with status: ${status}`)
}

updateRewardsInfo()
  .then(() => logger.info('Finished successfully'))
  .catch((err) => logger.error('Error encountered', err))
