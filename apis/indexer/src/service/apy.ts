import { OOGA_REWARDS_ABI, getBaseConfig } from '@oogabooga/config-manager'
import { CacheService, getPublicClient } from '@oogabooga/core'
import { oogaRewardsInfo } from '@oogabooga/database/src/schema/core-schema'
import { and, asc, eq } from 'drizzle-orm'
import { zeroAddress } from 'viem'
import { CHAIN_ID, NODE_ENV, RPC_URL } from '../config'
import { coreDb } from '../db'

const YEAR_IN_DAYS = 365
const REWARDS_STATE = 'REWARDS_STATE'

const { cycleDurationDays, oogaRewardsAddress, oogaTokenAddress } =
  getBaseConfig(CHAIN_ID, NODE_ENV)
const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

const rewardsStateCache = new CacheService({
  [REWARDS_STATE]: {
    ttl: 10 * 60 * 1_000, // 10 minutes
  },
})

export const getAPY = async () => {
  const allTimeRewardsInfoTimeline = await coreDb
    .select({
      accRewardsPerShare: oogaRewardsInfo.accRewardsPerShare,
    })
    .from(oogaRewardsInfo)
    .where(
      and(
        eq(oogaRewardsInfo.chainId, CHAIN_ID),
        eq(oogaRewardsInfo.oogaRewards, oogaRewardsAddress),
      ),
    )
    .orderBy(asc(oogaRewardsInfo.timestamp))

  let currentRewardsState

  if (oogaRewardsAddress !== zeroAddress) {
    currentRewardsState = await rewardsStateCache.get(
      { baseKey: REWARDS_STATE },
      async () => {
        const latestBlockNumber = await publicClient.getBlock()
        return publicClient.readContract({
          address: oogaRewardsAddress,
          abi: OOGA_REWARDS_ABI,
          functionName: 'rewardsInfo',
          args: [oogaTokenAddress],
          blockNumber: latestBlockNumber.number,
        })
      },
    )
  }

  if (!currentRewardsState) return 0

  const cycleReturns: number[] = []
  const [accRewardsPerShare] = currentRewardsState
  if (!allTimeRewardsInfoTimeline.length) {
    // It means it's the first ever cycle
    cycleReturns.push(Number(accRewardsPerShare) / 10 ** 18 / 100)
  } else {
    const rewardsInfoTimeline = [
      ...allTimeRewardsInfoTimeline,
      {
        accRewardsPerShare,
      },
    ]
    for (let i = 1; i < rewardsInfoTimeline.length - 1; i++) {
      const currentAccRewards = Number(
        rewardsInfoTimeline[i].accRewardsPerShare,
      )
      const previousAccRewards = Number(
        rewardsInfoTimeline[i - 1].accRewardsPerShare,
      )

      const cycleReturnPercentage =
        (currentAccRewards - previousAccRewards) / 10 ** 18 / 100
      cycleReturns.push(cycleReturnPercentage)
    }
  }

  return calculateAPYFromTimeline(cycleReturns)
}

const calculateAPYFromTimeline = (cycleReturns: number[]): number => {
  if (cycleReturns.length === 0) return 0

  const avgWeeklyReturn =
    cycleReturns.reduce((sum, r) => sum + r, 0) / cycleReturns.length

  const apy = (1 + avgWeeklyReturn) ** (YEAR_IN_DAYS / cycleDurationDays) - 1

  const apyPercentage = apy * 100

  return apyPercentage
}
