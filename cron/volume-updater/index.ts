import { safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { and, coreSchema, eq, gt, lt, sum } from '@oogabooga/database'
import { WNATIVE } from '@oogabooga/graph'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import BigNumber from 'bignumber.js'
import { DateTime } from 'luxon'
import { type Address, erc20Abi, zeroAddress } from 'viem'
import { getDateBucketPonder } from './Utils'
import { CHAIN_ID, coreDb, ponderDb, publicClient } from './config'
import type { TokenPriceInput } from './graph'
import { getTokenPrices } from './graph/price'
import type { TimeUnit, VolumeResult } from './types'

export const getAssetVolume = async (
  start: number,
  end: number,
  interval: TimeUnit,
) => {
  const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)
  const [error, result] = await safeTry(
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
          eq(obRouterSwap.chainId, CHAIN_ID),
        ),
      )
      .groupBy(dateBucketSql, obRouterSwap.outputToken)
      .orderBy(dateBucketSql, obRouterSwap.outputToken),
  )

  if (error) return safeErrorStr('Failed to read ponder DB')
  return safeResult(result)
}

export async function getPriceAndVolume(tokens: TokenPriceInput[]) {
  const indexOfNative = tokens.findIndex((e) => e.address === zeroAddress)
  const [allPricesError, allPrices] = await getTokenPrices(
    tokens.map((token) => ({
      address:
        token.address === zeroAddress
          ? WNATIVE[CHAIN_ID].address
          : token.address,
      networkId: token.networkId,
      timestamp: token.timestamp,
    })),
  )
  if (allPricesError) return safeErrorStr(allPricesError)

  const decimalsResults = await publicClient.multicall({
    contracts: allPrices.map((entry) => ({
      allowFailure: false,
      batchSize: 0,
      address: entry.address as Address,
      abi: erc20Abi,
      functionName: 'decimals',
      args: [],
    })),
  })

  if (decimalsResults.find((r) => r.status !== 'success')) {
    return safeErrorStr('Decimals call failed')
  }

  return safeResult(
    allPrices.map(({ address, priceUsd }, i) => {
      const volume = tokens.find((t) => t.address === address)?.volume ?? 0
      const price = new BigNumber(priceUsd)
      const decimals = Number(decimalsResults[i].result)
      const totalVolume = price.multipliedBy(volume).dividedBy(10 ** decimals)
      return {
        address: indexOfNative === i ? zeroAddress : (address as Address),
        networkId: CHAIN_ID,
        priceUsd: price,
        volume: BigInt(volume),
        totalVolume,
        timestamp: tokens[0].timestamp,
      }
    }),
  )
}

export const runDailyVolumeCron = async () => {
  const endTime = DateTime.utc().startOf('hour').toJSDate()
  const startTime = DateTime.utc()
    .minus({ hours: 1 })
    .startOf('hour')
    .toJSDate()

  const [volumesError, volumesResult] = await getAssetVolume(
    startTime.getTime(),
    endTime.getTime(),
    'hour',
  )
  if (volumesError) {
    logger.warning(`[Volume Cron Error]: ${volumesError}`)
    return
  }

  const entries: TokenPriceInput[] = volumesResult.map((res: VolumeResult) => ({
    networkId: CHAIN_ID,
    address: res.token.toLowerCase(),
    volume: res.totalVolume!,
    timestamp: new Date(res.dateBucketSql).getTime() / 1000,
  }))

  const [pricesError, prices] = await getPriceAndVolume(entries)

  if (pricesError) {
    logger.warning(`[Volume Cron Error]: ${pricesError}`)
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
          price: entry.priceUsd.toString(),
        })),
      )
    }),
  )
  if (insertError) {
    logger.warning(`[Volume Cron Error]: ${insertError.message}`)
    return
  }
  logger.info(`[Volume Cron]: Added volume entries for ${prices.length} assets`)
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
