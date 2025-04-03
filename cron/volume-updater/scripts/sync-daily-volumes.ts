import { safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema, eq } from '@oogabooga/database'
import { sleep } from 'bun'
import { DateTime } from 'luxon'
import { getAssetVolume, getPriceAndVolume } from '..'
import { CHAIN_ID, coreDb } from '../config'
import type { TokenPriceInput } from '../graph'

const now = new Date()
const startTime = new Date('2025-02-06T00:00:00Z') // last sync date
const today = DateTime.fromJSDate(now).startOf('hour').toJSDate()

export const runDailyVolumeCron = async (startTime: Date, endTime: Date) => {
  const [volumesError, volumesResult] = await getAssetVolume(
    startTime.getTime(),
    endTime.getTime(),
    'hour',
  )

  if (volumesError) {
    logger.warning(`[Volume Cron Error]: ${volumesError}`)
    return
  }
  const nativeEntries: TokenPriceInput[] = volumesResult.nativeVolumes.map(
    (res) => ({
      networkId: CHAIN_ID,
      address: res.token.toLowerCase(),
      volume: res.totalVolume!,
      timestamp: new Date(res.dateBucketSql).getTime() / 1000,
    }),
  )
  const tokenEntries: TokenPriceInput[] = volumesResult.tokenVolumes.map(
    (res) => ({
      networkId: CHAIN_ID,
      address: res.token.toLowerCase(),
      volume: res.totalVolume!,
      timestamp: new Date(res.dateBucketSql).getTime() / 1000,
    }),
  )

  const [nativeErr, nativePrice] = await getPriceAndVolume(nativeEntries, true)
  const [tokenErr, tokenPrices] = await getPriceAndVolume(tokenEntries, false)

  if (nativeErr || tokenErr) {
    logger.warning(
      `[Volume Cron Error]: failed to get asset prices ${nativeErr ?? tokenErr}`,
    )
    return
  }

  const prices = [...nativePrice, ...tokenPrices]
  // faildafe incase the sync script is ran over the same date from
  // adding duplicate entries
  const [existsError, existingEntries] = await safeTry(
    coreDb
      .select()
      .from(coreSchema.dailyVolume)
      .where(eq(coreSchema.dailyVolume.date, startTime))
      .execute(),
  )

  if (existsError) {
    logger.warning(
      `[Volume Cron Existing Values Error]: ${existsError.message}`,
    )
    return
  }

  const existingAssets = new Set(
    existingEntries.map((entry: any) => entry.asset_address),
  )

  const toInsert = prices.filter((entry) => !existingAssets.has(entry.address))
  if (toInsert.length === 0) {
    logger.info(
      `[Volume Cron]: Volume entries for ${startTime.toISOString()} to add.`,
    )
    return
  }

  const [insertError, _] = await safeTry(
    coreDb.transaction(async (tx) => {
      await tx.insert(coreSchema.dailyVolume).values(
        prices.map((entry) => ({
          asset_address: entry.address,
          chain_id: CHAIN_ID.toString(),
          date: new Date(entry.timestamp * 1000),
          volume: entry.volume.toString(),
          total_volume: entry.totalVolume.toString(),
          price: entry.priceUsd.priceUsd.toString(),
        })),
      )
    }),
  )
  if (insertError) {
    logger.error(`[Volume Cron Error]: ${insertError.message}`)
    return
  }
  logger.info(
    `Added entries for ${toInsert.length} assets ${new Date(prices[0].timestamp * 1000)}`,
  )
}

async function runVolumeUpdaterForPeriod(
  startDate: Date,
  endDate: Date,
): Promise<void> {
  let current = DateTime.fromJSDate(startDate)
  const end = DateTime.fromJSDate(endDate)

  while (current < end) {
    const hourStart = current.toJSDate()
    const hourEnd = current.plus({ hours: 1 }).toJSDate()

    const [error, _] = await safeTry(runDailyVolumeCron(hourStart, hourEnd))
    if (error) logger.error(error.message)

    await sleep(50)
    current = current.plus({ hours: 1 })
  }
}

if (import.meta.main) {
  runVolumeUpdaterForPeriod(startTime, today)
    .then(() => {
      logger.info('Volume updater finished for the entire period.')
      process.exit(0)
    })
    .catch((err) => {
      logger.error('Error encountered during volume updater for period', err)
      process.exit(1)
    })
}
