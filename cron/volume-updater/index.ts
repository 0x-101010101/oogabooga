import { getPublicClient, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  and,
  coreSchema,
  createCoreDb,
  desc,
  eq,
  gt,
  inArray,
  lt,
  sum,
} from '@oogabooga/database'
import { createPonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import { DateTime } from 'luxon'
import type { Address } from 'viem'
import { getBlockNumberRange, getDateBucketPonder } from './Utils'
import {
  CHAIN_ID,
  CORE_DATABASE_URL,
  DATABASE_URL,
  RPC_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
import type { PriceResult, VolumeResult } from './types'

logger.init(
  'update-daily-volume-info-cron',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

export const ponderDb = createPonderDb(DATABASE_URL)
const coreDb = createCoreDb(CORE_DATABASE_URL)
const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

export const getAssetVolume = async (start: number, end: number) => {
  const dateBucketSql = getDateBucketPonder('day', obRouterSwap.timestamp)
  return await ponderDb
    .select({
      dateBucketSql,
      token: obRouterSwap.outputToken,
      totalVolume: sum(obRouterSwap.amountOut),
      blockNumber: obRouterSwap.blockNumber,
    })
    .from(obRouterSwap)
    .where(
      and(
        gt(obRouterSwap.timestamp, new Date(start)),
        lt(obRouterSwap.timestamp, new Date(end)),
        gt(obRouterSwap.amountOut, 0n),
        eq(obRouterSwap.chainId, CHAIN_ID),
      ),
    )
    .groupBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.blockNumber)
    .orderBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.blockNumber)
}

export const getAssetPrices = async (
  assets: Address[],
  blockNumbers: string[],
) => {
  return await coreDb
    .select({
      address: coreSchema.priceData.address,
      block_number: coreSchema.priceData.block_number,
      price: coreSchema.priceData.price,
    })
    .from(coreSchema.priceData)
    .where(
      and(
        inArray(coreSchema.priceData.address, assets),
        inArray(coreSchema.priceData.block_number, blockNumbers),
      ),
    )
}

export const getLatestVolumeEntry = async () => {
  const result = await coreDb
    .select({
      block_number: coreSchema.dailyVolume.date,
    })
    .from(coreSchema.dailyVolume)
    .orderBy(desc(coreSchema.dailyVolume.date))
    .limit(1)

  return DateTime.fromJSDate(result[0].block_number)
    .plus({ days: 1 })
    .toJSDate()
}

export const runDailyVolumeCron = async () => {
  const currentBlockNumber = await publicClient.getBlock()
  const blockNumbers = getBlockNumberRange(currentBlockNumber.number)

  const startTimestamp = await getLatestVolumeEntry()
  const endTimestamp = new Date(Number(currentBlockNumber.timestamp) * 1000)

  const assetVolumeMap = new Map<string, number>()
  const [volumesError, volumesResult] = await safeTry(
    getAssetVolume(startTimestamp.getTime(), endTimestamp.getTime()),
  )
  if (volumesError) {
    logger.error(`[Volume Cron Error]: ${volumesError.message}`)
    return
  }

  volumesResult.forEach((res: VolumeResult) => {
    assetVolumeMap.set(res.token, Number(res.totalVolume))
  })

  const assets = Array.from(
    new Set(volumesResult.map((res: VolumeResult) => res.token)),
  )

  const [pricesError, prices] = await safeTry(
    getAssetPrices(assets, blockNumbers),
  )

  if (pricesError) {
    logger.error(`[Volume Cron Error]: ${pricesError.message}`)
    return
  }
  const uniqueMap = prices.reduce(
    (acc: Map<string, PriceResult>, row: PriceResult) => {
      if (!acc.has(row.address)) acc.set(row.address, row)
      return acc
    },
    new Map<string, PriceResult>(),
  )

  const dailyVolumes = Array.from(uniqueMap.values()).map((row) => {
    const asset = row.address
    const price = Number(row.price)
    const volume = assetVolumeMap.get(asset) || 0
    const totalVolume = price * volume
    return {
      asset,
      price,
      volume,
      totalVolume,
      block: row.block_number.toString(),
    }
  })

  const [existsError, existingEntries] = await safeTry(
    coreDb
      .select({ id: coreSchema.dailyVolume.id })
      .from(coreSchema.dailyVolume)
      .where(eq(coreSchema.dailyVolume.date, endTimestamp))
      .execute(),
  )

  if (existsError) {
    logger.error(`[Volume Cron Error]: ${existsError.message}`)
    return
  }

  if (existingEntries.length > 0) {
    logger.info(
      `[Volume Cron]: volumes for ${startTimestamp.toISOString()} already exists.`,
    )
    return
  }

  const [error, _] = await safeTry(
    coreDb.transaction(async (tx) => {
      await tx.insert(coreSchema.dailyVolume).values(
        dailyVolumes.map((entry) => ({
          asset_address: entry.asset,
          chain_id: CHAIN_ID.toString(),
          date: endTimestamp,
          block_number: entry.block,
          total_volume: entry.totalVolume.toString(),
          volume: entry.volume.toString(),
          price: entry.price.toString(),
        })),
      )
    }),
  )

  if (error) {
    logger.error(`[Volume Cron Error]: ${error.message}`)
    return
  }
  logger.info(`[Volume Cron]: Added volume ${dailyVolumes.length} entries`)
}

runDailyVolumeCron()
  .then(() => {
    logger.info('Finished successfully')
    process.exit(0)
  })
  .catch((err) => {
    logger.error('Error encountered', err)
    process.exit(1)
  })
