import { oogaRewardsInfo } from '@oogabooga/database/src/schema/main-schema'
import { db } from '..'

export const getAPY = async () => {
  const allTimeRewardsInfoTimeline = await db.select().from(oogaRewardsInfo)

  const accRewardsPerShare = allTimeRewardsInfoTimeline.map((rewardsInfo) => {
    return Number.parseInt(
      (rewardsInfo.accRewardsPerShare / 10n ** 18n).toString(),
    )
  })

  return calculateAPYFromTimeline(accRewardsPerShare)
}

export const calculateAPYFromTimeline = (weeklyReturns: number[]): number => {
  const weeklyReturnsDecimal = weeklyReturns.map((r) => r / 100)

  const avgWeeklyReturn =
    weeklyReturnsDecimal.reduce((sum, r) => sum + r, 0) /
    weeklyReturnsDecimal.length

  const apy = (1 + avgWeeklyReturn) ** 52 - 1

  const apyPercentage = apy * 100

  return apyPercentage
}
