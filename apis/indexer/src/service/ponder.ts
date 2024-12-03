import type { PonderDb } from '@oogabooga/ponder'
import { oogaBuck } from '@oogabooga/ponder/schema'
import { desc, gt, sql, sum } from 'drizzle-orm'
import type { Address, Hex } from 'viem'
import type { TimeUnit } from '../types'
import { getDateBucketSQL } from './helper'

// Have to use `sql` to avoid TypeScript error for the time being as drizzle versions are incompatible
export class OogaBucksAnalytics {
  constructor(private readonly ponderDb: PonderDb) {}

  async getHolderAddresses() {
    const total = sum(
      sql`case when ${oogaBuck.action} = 'mint' then ${oogaBuck.amount} else -${oogaBuck.amount} end`,
    )
    return this.ponderDb
      .select({
        total,
        address: sql<Address>`${oogaBuck.address}`,
      })
      .from(sql`${oogaBuck}`)
      .groupBy(sql`${oogaBuck.address}`)
      .orderBy(desc(total))
      .having(({ total }) => gt(total, 0))
  }

  async getConvertTransactions() {
    return this.ponderDb
      .select({
        txHash: sql<Hex>`${oogaBuck.txnHash}`,
        address: sql<Address>`${oogaBuck.address}`,
        amount: sql<string>`${oogaBuck.amount}`,
        timestamp: sql<Date>`${oogaBuck.timestamp}`,
      })
      .from(sql`${oogaBuck}`)
      .orderBy(desc(sql`${oogaBuck.timestamp}`))
      .where(sql`${oogaBuck.action} = 'burn'`)
  }

  async getClaimTransactions() {
    return this.ponderDb
      .select({
        txHash: sql<Hex>`${oogaBuck.txnHash}`,
        address: sql<Address>`${oogaBuck.address}`,
        amount: sql<string>`${oogaBuck.amount}`,
        timestamp: sql<Date>`${oogaBuck.timestamp}`,
      })
      .from(sql`${oogaBuck}`)
      .orderBy(desc(sql`${oogaBuck.timestamp}`))
      .where(sql`${oogaBuck.action} = 'mint'`)
  }

  async getClaimVolume(interval: TimeUnit) {
    const dateBucketSql = getDateBucketSQL(interval, sql`${oogaBuck.timestamp}`)

    return this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        totalVolume: sql<string>`sum(${oogaBuck.amount})`,
      })
      .from(sql`${oogaBuck}`)
      .where(sql`${oogaBuck.action} = 'mint'`)
      .groupBy(dateBucketSql)
      .orderBy(dateBucketSql)
  }

  async getConvertVolume(interval: TimeUnit) {
    const dateBucketSql = getDateBucketSQL(interval, sql`${oogaBuck.timestamp}`)

    return this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        totalVolume: sql<string>`sum(${oogaBuck.amount})`,
      })
      .from(sql`${oogaBuck}`)
      .where(sql`${oogaBuck.action} = 'burn'`)
      .groupBy(dateBucketSql)
      .orderBy(dateBucketSql)
  }

  async getHoldingStats() {
    const [{ totalBurnVolume, totalMintVolume }] = await this.ponderDb
      .select({
        totalMintVolume: sql<string>`sum(case when ${oogaBuck.action} = 'mint' then ${oogaBuck.amount} else 0 end)`,
        totalBurnVolume: sql<string>`sum(case when ${oogaBuck.action} = 'burn' then ${oogaBuck.amount} else 0 end)`,
      })
      .from(sql`${oogaBuck}`)
    return {
      totalBurnVolume: totalBurnVolume ?? '0',
      totalMintVolume: totalMintVolume ?? '0',
      holdingAmount: (
        BigInt(totalMintVolume) - BigInt(totalBurnVolume)
      ).toString(),
      holdingRate: (totalMintVolume && totalBurnVolume
        ? Number(totalMintVolume) /
          (Number(totalBurnVolume) + Number(totalMintVolume))
        : 0
      ).toString(),
    }
  }
}
