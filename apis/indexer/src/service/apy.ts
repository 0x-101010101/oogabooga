import {
  getSourceChainConfig,
  OOGA_REWARDS_ABI,
} from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import type { CoreDb } from '@oogabooga/database'
import { oogaRewardsInfo } from '@oogabooga/database/src/schema/core-schema'
import { and, eq } from 'drizzle-orm'
import { CHAIN_ID, NODE_ENV, RPC_URL } from '../config'

const YEAR_IN_DAYS = 365
// const REWARDS_STATE = 'REWARDS_STATE'

// here we ahrdcode the chain id to berachain as we only have ooga rewards and ooga token there
const { oogaRewardsAddress, oogaTokenAddress } = getSourceChainConfig(
  80094,
  NODE_ENV,
)
const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

export class APYCalculator {
  constructor(private readonly coreDb: CoreDb) {}

  public async getAPY(chainId?: number) {
    const [historicalData, [[currentDistributionAmount], totalAllocation]] =
      await Promise.all([
        this.coreDb
          .select({
            currentDistributionAmount:
              oogaRewardsInfo.currentDistributionAmount,
            totalAllocation: oogaRewardsInfo.totalAllocation,
          })
          .from(oogaRewardsInfo)
          .where(
            and(
              chainId ? eq(oogaRewardsInfo.chainId, chainId) : undefined,
              eq(oogaRewardsInfo.oogaRewards, oogaRewardsAddress),
            ),
          ),
        publicClient.multicall({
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
          ],
        }),
      ])

    const historicalAndNewData = [
      ...historicalData,
      { currentDistributionAmount, totalAllocation },
    ]

    const snapshotsWithValidTotalAllocation = historicalAndNewData.filter(
      ({ totalAllocation }) => totalAllocation !== 0n,
    )

    const averageRatio =
      snapshotsWithValidTotalAllocation.reduce(
        (a, b) =>
          a + Number(b.currentDistributionAmount) / Number(b.totalAllocation),
        0,
      ) / snapshotsWithValidTotalAllocation.length

    const apy = averageRatio * YEAR_IN_DAYS * 100

    return apy.toFixed(2)
  }
}
