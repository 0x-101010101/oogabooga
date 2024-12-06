import type { PonderDb } from '@oogabooga/ponder'
import { burnAction, mintAction, oogaBuck } from '@oogabooga/ponder/schema'
import { desc, eq, gt, sql, sum } from 'drizzle-orm'
import type { Address } from 'viem'
import type { TimeUnit } from '../types'
import { getDateBucketPonder } from './helper'

export class OogaBucksAnalytics {
  constructor(private readonly ponderDb: PonderDb) {}

  async getHolderAddresses() {
    const total = sum(
      sql`case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else -${oogaBuck.amount} end`,
    )
    return this.ponderDb
      .select({
        total,
        address: oogaBuck.address,
      })
      .from(oogaBuck)
      .groupBy(oogaBuck.address)
      .orderBy(desc(total))
      .having(({ total }) => gt(total, 0))
  }

  async getHoldersCumulative(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, oogaBuck.timestamp)

    const transactions = await this.ponderDb
      .select({
        address: oogaBuck.address,
        day: dateBucket.as('day'),
        amount: sql<string>`sum(case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else -${oogaBuck.amount} end)`,
      })
      .from(oogaBuck)
      .groupBy(oogaBuck.address, dateBucket)
      .orderBy(dateBucket)

    if (transactions.length === 0) {
      return []
    }

    const days: { holders: number; date: Date }[] = []
    const holders = new Map<Address, bigint>()
    let prevDate = transactions[0].day

    const getCurrentHolders = () =>
      holders
        .values()
        .filter((v) => v > 0n)
        .toArray().length

    for (const { address, day, amount: _amount } of transactions) {
      const amount = BigInt(_amount)
      const holder = holders.get(address)
      if (holder === undefined) {
        holders.set(address, amount)
      } else {
        holders.set(address, holder + amount)
      }

      if (day !== prevDate) {
        days.push({ holders: getCurrentHolders(), date: prevDate })
        prevDate = day
      }
    }

    // Add last date if not added yet
    const lastTransaction = transactions.at(-1)
    if (lastTransaction) {
      days.push({ holders: getCurrentHolders(), date: lastTransaction.day })
    }

    return days
  }

  async getConvertTransactions() {
    return this.ponderDb
      .select({
        txHash: oogaBuck.txnHash,
        address: oogaBuck.address,
        amount: oogaBuck.amount,
        timestamp: oogaBuck.timestamp,
      })
      .from(oogaBuck)
      .orderBy(desc(oogaBuck.timestamp))
      .where(eq(oogaBuck.action, burnAction))
  }

  async getClaimTransactions() {
    return this.ponderDb
      .select({
        txHash: oogaBuck.txnHash,
        address: oogaBuck.address,
        amount: oogaBuck.amount,
        timestamp: oogaBuck.timestamp,
      })
      .from(oogaBuck)
      .orderBy(desc(oogaBuck.timestamp))
      .where(eq(oogaBuck.action, mintAction))
  }

  async getClaimVolume(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, oogaBuck.timestamp)

    return this.ponderDb
      .select({
        dateBucket,
        totalVolume: sum(oogaBuck.amount),
      })
      .from(oogaBuck)
      .where(eq(oogaBuck.action, mintAction))
      .groupBy(dateBucket)
      .orderBy(dateBucket)
  }

  async getConvertVolume(interval: TimeUnit) {
    const dateBucketSql = getDateBucketPonder(interval, oogaBuck.timestamp)

    return this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        totalVolume: sum(oogaBuck.amount),
      })
      .from(oogaBuck)
      .where(eq(oogaBuck.action, burnAction))
      .groupBy(dateBucketSql)
      .orderBy(dateBucketSql)
  }

  async getHoldingStats() {
    const [{ totalBurnVolume, totalMintVolume }] = await this.ponderDb
      .select({
        totalMintVolume: sum(
          sql`case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else 0 end`,
        ),
        totalBurnVolume: sum(
          sql`case when ${eq(oogaBuck.action, burnAction)} then ${oogaBuck.amount} else 0 end`,
        ),
      })
      .from(oogaBuck)
    return {
      totalBurnVolume: totalBurnVolume ?? '0',
      totalMintVolume: totalMintVolume ?? '0',
      holdingAmount: (
        BigInt(totalMintVolume ?? 0) - BigInt(totalBurnVolume ?? 0)
      ).toString(),
      holdingRate: (totalMintVolume && totalBurnVolume
        ? Number(totalMintVolume) /
          (Number(totalBurnVolume) + Number(totalMintVolume))
        : 0
      ).toString(),
    }
  }
}
