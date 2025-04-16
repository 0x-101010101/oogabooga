import { getBaseConfig } from '@oogabooga/config-manager'
import { OOGA_REWARDS_ABI } from '@oogabooga/config-manager/abi/oogaRewardsAbi'
import { getBlockNumberCall } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { createCoreDb } from '@oogabooga/database'
import { oogaRewardsInfo } from '@oogabooga/database/src/schema/core-schema'
import { publicClientConfig } from '@oogabooga/graph/config'
import { http, createPublicClient } from 'viem'
import {
  CHAIN_ID,
  DATABASE_URL,
  NODE_ENV,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'

logger.init(
  'rewards-snapshot',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const publicClient = createPublicClient({
  ...publicClientConfig[CHAIN_ID],
  transport: http(RPC_URL),
  batch: {
    multicall: true,
  },
})

const { oogaRewardsAddress, oogaTokenAddress } = getBaseConfig(
  CHAIN_ID,
  NODE_ENV,
)

const coreDb = createCoreDb(DATABASE_URL)

async function saveSnapshotData() {
  const [
    [
      currentDistributionAmount,
      currentCycleDistributedAmount,
      pendingAmount,
      distributedAmount,
      accRewardsPerShare,
      lastUpdateTime,
      cycleRewardsPercent,
    ],
    totalAllocation,
    blockNumber,
  ] = await publicClient.multicall({
    allowFailure: false,
    contracts: [
      {
        address: oogaRewardsAddress,
        abi: OOGA_REWARDS_ABI,
        functionName: 'rewardsInfo',
        args: [oogaTokenAddress],
      },
      {
        address: oogaRewardsAddress,
        abi: OOGA_REWARDS_ABI,
        functionName: 'totalAllocation',
      },
      getBlockNumberCall(publicClient),
    ],
  })

  await coreDb.insert(oogaRewardsInfo).values({
    chainId: CHAIN_ID,
    currentDistributionAmount,
    currentCycleDistributedAmount,
    pendingAmount,
    distributedAmount,
    accRewardsPerShare,
    lastUpdateTime,
    cycleRewardsPercent,
    totalAllocation,
    oogaRewards: oogaRewardsAddress,
    timestamp: Number(Date.now() / 1_000),
    blockNumber: Number(blockNumber),
  })
}

saveSnapshotData()
  .then(() => {
    logger.info('Rewards snapshot finished')
    process.exit(0)
  })
  .catch((e) => {
    logger.error('Error encountered during snapshot', e)
    process.exit(-1)
  })
