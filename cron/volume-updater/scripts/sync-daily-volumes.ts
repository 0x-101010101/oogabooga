import { safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema, eq } from '@oogabooga/database'
import { sleep } from 'bun'
import { DateTime } from 'luxon'
import { getAssetVolume, getPriceAndVolume } from '..'
import { CHAIN_ID, coreDb, isLocalRun } from '../config'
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
    logger.error(
      `[Volume Cron]: ${volumesError.message} ${startTime}`,
      volumesError,
    )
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

  if (tokenErr) {
    logger.error(
      `[Volume Cron]: failed to get token prices ${tokenErr?.message} ${startTime}`,
      tokenErr,
    )
    return
  }

  if (nativeErr) {
    logger.error(
      `[Volume Cron]: failed to get native prices ${nativeErr?.message} ${startTime}`,
      nativeErr,
    )
    return
  }

  const prices = [...nativePrice, ...tokenPrices]
  // failSafe incase the sync script is ran over the same date from adding duplicate entries
  const [existsError, existingEntries] = await safeTry(
    coreDb
      .select()
      .from(coreSchema.dailyVolume)
      .where(eq(coreSchema.dailyVolume.date, startTime))
      .execute(),
  )

  if (existsError) {
    logger.error(
      `[Volume Cron]: ${existsError.message} ${startTime}`,
      existsError,
    )
    return
  }

  const existingAssets = new Set(
    existingEntries.map((entry: any) => entry.asset_address),
  )

  const toInsert = prices.filter((entry) => !existingAssets.has(entry.address))
  if (toInsert.length === 0) {
    logger.warning(
      `[Volume Cron]: Skipping all entries. Adding no entries ${startTime}`,
    )
    return
  }

  if (!isLocalRun) {
    const [insertError, _] = await safeTry(
      coreDb.transaction(async (tx) => {
        await tx.insert(coreSchema.dailyVolume).values(
          toInsert.map((entry) => ({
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
      logger.error(
        `[Volume Cron Error]: ${insertError.message} ${startTime}`,
        insertError,
      )
      return
    }
  }
  logger.info(`Added entries for ${toInsert.length} assets ${startTime}`)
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
