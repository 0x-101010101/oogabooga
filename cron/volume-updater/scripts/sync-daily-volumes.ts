import { safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema, createCoreDb, eq } from '@oogabooga/database'
import { createPonderDb } from '@oogabooga/ponder'
import { DateTime } from 'luxon'
import { getAssetPrices, getAssetVolume } from '..'
import { getBlockNumberRange } from '../Utils'
import {
  CHAIN_ID,
  CORE_DATABASE_URL,
  DATABASE_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from '../config'
import type { PriceResult, VolumeResult } from '../types'

logger.init(
  'daily-volume-sync',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

export const ponderDb = createPonderDb(DATABASE_URL)
const coreDb = createCoreDb(CORE_DATABASE_URL)

const now = new Date()
const startTime = new Date('2025-02-06T00:00:00Z')
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

export const runDailyVolumeCron = async (startOfDay: Date, endOfDay: Date) => {
  const assetVolumeMap = new Map<string, number>()
  const [volumesError, volumesResult] = await safeTry(
    getAssetVolume(startOfDay.getTime(), endOfDay.getTime()),
  )
  if (volumesError) {
    logger.error(`[Volume Cron Volume Error]: ${volumesError.message}`)
    return
  }

  volumesResult.forEach((res: VolumeResult) => {
    assetVolumeMap.set(res.token, Number(res.totalVolume))
  })

  const assets = Array.from(
    new Set(volumesResult.map((res: VolumeResult) => res.token)),
  )

  const blockNumbers = getBlockNumberRange(BigInt(volumesResult[0].blockNumber))
  const [pricesError, prices] = await safeTry(
    getAssetPrices(assets, blockNumbers),
  )

  if (pricesError) {
    logger.error(`[Volume Cron Prices Error]: ${pricesError.message}`)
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
      .where(eq(coreSchema.dailyVolume.date, startOfDay)),
  )

  if (existsError) {
    logger.error(`[Volume Cron Existing Values Error]: ${existsError.message}`)
    return
  }

  if (existingEntries.length > 0) {
    logger.info(
      `[Volume Cron]: volumes for ${startOfDay.toISOString()} already exists.`,
    )
    return
  }

  const [error, _] = await safeTry(
    coreDb.transaction(async (tx) => {
      await tx.insert(coreSchema.dailyVolume).values(
        dailyVolumes.map((entry) => ({
          asset_address: entry.asset,
          chain_id: CHAIN_ID.toString(),
          date: startOfDay,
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

async function runVolumeUpdaterForPeriod(
  startDate: Date,
  endDate: Date,
): Promise<void> {
  let current = DateTime.fromJSDate(startDate)
  const end = DateTime.fromJSDate(endDate)

  while (current < end) {
    const dayStart = current.toJSDate()
    const dayEnd = current.plus({ days: 1 }).toJSDate()

    logger.info(`Running volume updater for day: ${current.toISODate()}`)
    const [error, _] = await safeTry(runDailyVolumeCron(dayStart, dayEnd))
    if (error) logger.info(`[Volume Sync Error]: ${error.message}`)

    current = current.plus({ days: 1 })
  }
}

runVolumeUpdaterForPeriod(startTime, today)
  .then(() => {
    logger.info('Volume updater finished for the entire period.')
    process.exit(0)
  })
  .catch((err) => {
    logger.error('Error encountered during volume updater for period', err)
    process.exit(1)
  })
