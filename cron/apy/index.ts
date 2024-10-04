import { getBaseConfig } from '@oogabooga/config-manager'
import { OOGA_REWARDS_ABI } from '@oogabooga/config-manager/abi/oogaRewardsAbi'
import { createDb } from '@oogabooga/database'
import {
  oogaRewardsInfo,
  oogaRewardsProcessingStats,
} from '@oogabooga/database/src/schema/main-schema'
import { logger } from '@oogabooga/utils'
import { getPublicClient } from '@oogabooga/utils/src/chainClient'
import { desc } from 'drizzle-orm'
import { DateTime } from 'luxon'
import {
  CHAIN_ID,
  DATABASE_URL,
  FIRST_CYCLE_TIMESTAMP,
  NODE_ENV,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'

logger.init('apy', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

const { oogaRewardsAddress, oogaTokenAddress } = getBaseConfig(
  CHAIN_ID,
  NODE_ENV,
)

const db = createDb(DATABASE_URL)

const getLastStats = async (db: ReturnType<typeof createDb>) => {
  const result = await db
    .select()
    .from(oogaRewardsProcessingStats)
    .orderBy(desc(oogaRewardsProcessingStats.createdAt))
    .limit(1)
    .execute()

  return result[0]
}

const getLastCycleRewardsInfo = async (db: ReturnType<typeof createDb>) => {
  const result = await db
    .select()
    .from(oogaRewardsInfo)
    .orderBy(desc(oogaRewardsInfo.timestamp))
    .limit(1)
    .execute()

  return result[0]
}

export const fetchCycleData = async () => {
  const blockNumber = await publicClient.getBlockNumber()

  const [processingStats, lastCycleRewardsInfo] = await Promise.all([
    getLastStats(db),
    getLastCycleRewardsInfo(db),
  ])

  if (!processingStats) {
    throw new Error('No processing stats found')
  }
  const lastSynchronizedBlock = await publicClient.getBlock({
    blockNumber: BigInt(processingStats.lastSynchronizedBlock),
  })

  logger.info(`Last synchronized block ${lastSynchronizedBlock.number}`)

  const cycleTimelinetoSync = getCycleTimeline(
    DateTime.fromSeconds(
      lastCycleRewardsInfo?.timestamp ?? FIRST_CYCLE_TIMESTAMP,
    ),
  )

  const cyleStartTimeBlocks = (
    await Promise.all(
      cycleTimelinetoSync.map((timestamp) =>
        findBlockByTimestamp(
          timestamp,
          lastSynchronizedBlock.number,
          blockNumber,
        ),
      ),
    )
  ).filter((b) => !!b)

  logger.info(`Found new cycle start time blocks ${cyleStartTimeBlocks.length}`)

  const rewardsInfoTimeline = await Promise.all(
    cyleStartTimeBlocks.map(async (block) => {
      const [
        currentDistributionAmount,
        currentCycleDistributedAmount,
        pendingAmount,
        distributedAmount,
        accRewardsPerShare,
        lastUpdateTime,
        cycleRewardsPercent,
      ] = await publicClient.readContract({
        address: oogaRewardsAddress,
        abi: OOGA_REWARDS_ABI,
        functionName: 'rewardsInfo',
        args: [oogaTokenAddress],
        blockNumber: block.number,
      })

      return {
        currentDistributionAmount,
        currentCycleDistributedAmount,
        pendingAmount,
        distributedAmount,
        accRewardsPerShare,
        lastUpdateTime,
        cycleRewardsPercent,
        timestamp: Number.parseInt(block.timestamp.toString()),
        blockNumber: Number.parseInt(block.number.toString()),
      }
    }),
  )

  return db.transaction(async (tx) => {
    if (rewardsInfoTimeline.length) {
      await tx.insert(oogaRewardsInfo).values(rewardsInfoTimeline)
    }

    await tx.insert(oogaRewardsProcessingStats).values({
      lastSynchronizedBlock: Number.parseInt(blockNumber.toString()),
    })
  })
}

export const getCycleTimeline = (
  firstCycleStartTime = DateTime.fromSeconds(1724079328),
): number[] => {
  const timeline = []
  const currentTime = DateTime.now()
  let cycleIterator = firstCycleStartTime

  while (currentTime >= cycleIterator) {
    timeline.push(cycleIterator)
    cycleIterator = cycleIterator.plus({ week: 1 })
  }

  return timeline.map((dt) => dt.toSeconds())
}

async function findBlockByTimestamp(
  targetTimestamp: number,
  startBlock: bigint,
  endBlock: bigint,
) {
  let resultBlock = null

  while (startBlock <= endBlock) {
    const midBlock = (startBlock + endBlock) / 2n
    const block = await publicClient.getBlock({ blockNumber: midBlock })

    if (!block || typeof block.timestamp !== 'bigint') {
      throw new Error('Failed to fetch block or invalid timestamp')
    }

    if (block.timestamp === BigInt(targetTimestamp)) {
      return block
    } else if (block.timestamp < BigInt(targetTimestamp)) {
      resultBlock = block
      startBlock = midBlock + 1n
    } else {
      endBlock = midBlock - 1n
    }
  }

  return resultBlock
}

fetchCycleData()
  .then(() => {
    logger.info('APY data sync finished')
    process.exit(0)
  })
  .catch((e) => {
    logger.error('Error encountered during APY sync', e)
    process.exit(-1)
  })
