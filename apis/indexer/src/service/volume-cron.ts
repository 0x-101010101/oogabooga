import { safeError, safeResult, safeTry } from '@oogabooga/core'
import type { ExtractorSupportedChainId } from '@oogabooga/graph/config'
import type { PonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import { and, eq, gt, lt, ne, sum } from 'drizzle-orm'
import { zeroAddress } from 'viem'
import { ponderDb } from '../db'
import type { TimeUnit } from '../types'
import { getDateBucketPonder } from './helper'

export class VolumeCronAnalytics {
  constructor(
    private readonly ponderDb: PonderDb,
    private readonly chainId: ExtractorSupportedChainId,
  ) {}

  async getAssetVolume(start: number, end: number, interval: TimeUnit) {
    const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)

    const [errorToken, tokenResult] = await safeTry(
      this.ponderDb
        .select({
          dateBucketSql,
          token: obRouterSwap.outputToken,
          totalVolume: sum(obRouterSwap.amountOut),
        })
        .from(obRouterSwap)
        .where(
          and(
            gt(obRouterSwap.timestamp, new Date(start)),
            lt(obRouterSwap.timestamp, new Date(end)),
            gt(obRouterSwap.amountOut, 0n),
            eq(obRouterSwap.chainId, this.chainId),
            ne(obRouterSwap.outputToken, zeroAddress), // Exclude native
          ),
        )
        .groupBy(dateBucketSql, obRouterSwap.outputToken)
        .orderBy(dateBucketSql, obRouterSwap.outputToken),
    )

    const [errorNative, nativeResult] = await safeTry(
      ponderDb
        .select({
          dateBucketSql,
          token: obRouterSwap.outputToken,
          totalVolume: sum(obRouterSwap.amountOut),
        })
        .from(obRouterSwap)
        .where(
          and(
            gt(obRouterSwap.timestamp, new Date(start)),
            lt(obRouterSwap.timestamp, new Date(end)),
            gt(obRouterSwap.amountOut, 0n),
            eq(obRouterSwap.chainId, this.chainId),
            eq(obRouterSwap.outputToken, zeroAddress),
          ),
        )
        .groupBy(dateBucketSql, obRouterSwap.outputToken)
        .orderBy(dateBucketSql, obRouterSwap.outputToken), // only native
    )

    if (errorNative) return safeError(errorNative)
    if (errorToken) return safeError(errorToken)

    return safeResult({
      nativeVolumes: nativeResult,
      tokenVolumes: tokenResult,
    })
  }
}
