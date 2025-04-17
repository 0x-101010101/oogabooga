import { safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { and, coreSchema, eq, gt, lt, ne, sum } from '@oogabooga/database'
import { WNATIVE } from '@oogabooga/graph'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import BigNumber from 'bignumber.js'
import { DateTime } from 'luxon'
import { type Address, erc20Abi, zeroAddress } from 'viem'
import { getDateBucketPonder } from './Utils'
import { CHAIN_ID, coreDb, ponderDb, publicClient } from './config'
import type { TokenPrice, TokenPriceInput } from './graph'
import { getTokenPrices } from './graph/price'
import type { TimeUnit } from './types'

export const getAssetVolume = async (
  start: number,
  end: number,
  interval: TimeUnit,
) => {
  const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)

  const [errorToken, tokenResult] = await safeTry(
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
          eq(obRouterSwap.chainId, CHAIN_ID),
          eq(obRouterSwap.outputToken, zeroAddress),
        ),
      )
      .groupBy(dateBucketSql, obRouterSwap.outputToken)
      .orderBy(dateBucketSql, obRouterSwap.outputToken), // only native
  )

  if (errorToken || errorNative) return safeErrorStr('Failed to read ponder DB')

  return safeResult({
    nativeVolumes: nativeResult,
    tokenVolumes: tokenResult,
  })
}

export async function getPriceAndVolume(
  tokens: TokenPriceInput[],
  isNative: boolean,
) {
  const [allPricesError, allPrices] = await getTokenPrices(
    tokens.map((token) => ({
      address: isNative ? WNATIVE[CHAIN_ID].address : token.address,
      networkId: token.networkId,
      timestamp: token.timestamp,
    })),
  )
  if (allPricesError) return safeErrorStr(allPricesError)

  const allEntries = allPrices.map((price, i) => ({
    price: price,
    token: tokens[i],
  }))

  const validEntries = allEntries.filter(
    (entry): entry is { price: TokenPrice; token: TokenPriceInput } =>
      entry.price !== null,
  )

  if (validEntries.length < tokens.length) {
    const missingCount = tokens.length - validEntries.length
    logger.warning(
      `Prices not found for ${missingCount} tokens ${tokens.join(',')}`,
    )
  }

  const addresses = validEntries.map(({ price }) => price.address as Address)
  const decimalsResults = await publicClient.multicall({
    contracts: addresses.map((address) => ({
      allowFailure: false,
      batchSize: 0,
      address: address as Address,
      abi: erc20Abi,
      functionName: 'decimals',
      args: [],
    })),
  })

  if (decimalsResults.find((r) => r.status !== 'success')) {
    return safeErrorStr('Decimals call failed')
  }

  return safeResult(
    validEntries.map(({ price, token }, i) => {
      const priceBN = new BigNumber(price.priceUsd)
      const address = token.address
      const decimals = Number(decimalsResults[i].result) ?? 18

      const totalVolume = priceBN
        .multipliedBy(token.volume)
        .dividedBy(10 ** decimals)
      return {
        address: isNative ? zeroAddress : (address as Address),
        networkId: CHAIN_ID,
        priceUsd: price,
        volume: BigInt(token.volume),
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
    logger.info(`[Volume Cron]: Skipping all entries. Adding no entries`)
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

if (import.meta.main) {
  runDailyVolumeCron()
    .then(() => {
      logger.info('Finished successfully')
      process.exit(0)
    })
    .catch((err) => {
      logger.error('Error encountered', err)
      process.exit(1)
    })
}
