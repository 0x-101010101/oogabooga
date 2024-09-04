import { getBaseConfig } from '@oogabooga/config-manager'
import { OOGA_REWARDS_ABI } from '@oogabooga/config-manager/abi/oogaRewardsAbi'
import { logger } from '@oogabooga/utils'
import {
  getAccount,
  getPublicClient,
  getWalletClient,
} from '@oogabooga/utils/src/chainClient'
import { OOGA_ADDRESS, TOOGA_ADDRESS } from 'sushi'
import type { Address } from 'viem'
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
  const walletClient = getWalletClient(CHAIN_ID, RPC_URL, PRIVATE_KEY)
  const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
  const { oogaRewardsAddress } = getBaseConfig(CHAIN_ID, NODE_ENV)
  const oogaTokenAddress = (
    NODE_ENV === 'production' ? OOGA_ADDRESS[CHAIN_ID] : TOOGA_ADDRESS[CHAIN_ID]
  ) as Address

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
