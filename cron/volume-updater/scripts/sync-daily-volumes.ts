import { safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { coreSchema } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph/chain'
import { sleep } from 'bun'
import { DateTime } from 'luxon'
import { getAssetVolume, getPriceAndVolume } from '..'
import {
  configMap,
  coreDb,
  filterRunChainIds,
  isLocalRun,
  OVERRIDE_CHAIN_ID,
} from '../config'
import type { TokenPriceInput } from '../graph'
import { getInsertDetails } from '../Utils'

const now = new Date()
const startTime = configMap[OVERRIDE_CHAIN_ID ?? ChainId.BERACHAIN].startTime
const today = DateTime.fromJSDate(now).startOf('hour').toJSDate()

export const runDailyVolumeCron = async (startTime: Date, endTime: Date) => {
  const [volumesError, volumesResult] = await getAssetVolume(
    startTime.getTime(),
    endTime.getTime(),
    'hour',
    filterRunChainIds(),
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
      networkId: res.chainId,
      address: res.token.toLowerCase(),
      volume: res.totalVolume!,
      timestamp: new Date(res.dateBucketSql).getTime() / 1000,
    }),
  )
  const tokenEntries: TokenPriceInput[] = volumesResult.tokenVolumes.map(
    (res) => ({
      networkId: res.chainId,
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
  if (prices.length === 0) {
    logger.warning(`[Volume Cron]: No entries to add ${startTime}`)
    return
  }

  if (!isLocalRun) {
    const [insertError, inserts] = await safeTry(
      coreDb.transaction(async (tx) => {
        return await tx
          .insert(coreSchema.dailyVolume)
          .values(
            prices.map((entry) => ({
              asset_address: entry.address,
              chain_id: entry.networkId.toString(),
              date: new Date(entry.timestamp * 1000),
              volume: entry.volume.toString(),
              total_volume: entry.totalVolume.toString(),
              price: entry.priceUsd.priceUsd.toString(),
            })),
          )
          .returning({ chainId: coreSchema.dailyVolume.chain_id })
          .onConflictDoNothing()
      }),
    )
    if (insertError) {
      logger.error(
        `[Volume Cron Error]: ${insertError.message} ${startTime}`,
        insertError,
      )
      return
    }
    logger.info(
      `Added entries for ${inserts.length} assets on chains: ${getInsertDetails(inserts).join(', ')} at ${startTime}`,
    )
    return
  }
  logger.info(`Skipping DB insert for ${prices.length} assets ${startTime}`)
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
