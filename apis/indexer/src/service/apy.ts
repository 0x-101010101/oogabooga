import { oogaRewardsInfo } from '@oogabooga/database/src/schema/main-schema'
import { asc } from 'drizzle-orm'
import { db } from '../db'

export const getAPY = async () => {
  const allTimeRewardsInfoTimeline = await db
    .select()
    .from(oogaRewardsInfo)
    .orderBy(asc(oogaRewardsInfo.timestamp))

  const weeklyReturns: number[] = []
  for (let i = 1; i < allTimeRewardsInfoTimeline.length - 1; i++) {
    const currentAccRewards = Number(
      allTimeRewardsInfoTimeline[i].accRewardsPerShare,
    )
    const previousAccRewards = Number(
      allTimeRewardsInfoTimeline[i - 1].accRewardsPerShare,
    )

    const weeklyReturn =
      (currentAccRewards - previousAccRewards) / 10 ** 18 / 100
    weeklyReturns.push(weeklyReturn)
  }

  return calculateAPYFromTimeline(weeklyReturns)
}

export const calculateAPYFromTimeline = (weeklyReturns: number[]): number => {
  if (weeklyReturns.length === 0) return 0

  const avgWeeklyReturn =
    weeklyReturns.reduce((sum, r) => sum + r, 0) / weeklyReturns.length

  const apy = (1 + avgWeeklyReturn) ** 52 - 1

  const apyPercentage = apy * 100

  return apyPercentage
}
