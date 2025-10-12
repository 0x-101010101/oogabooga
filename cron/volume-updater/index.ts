import { safeError, safeResult, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { coreSchema } from '@oogabooga/database'
import { WNATIVE } from '@oogabooga/graph'
import { and, eq, gt, lt, ne, type SQL, sum } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import BigNumber from 'bignumber.js'
import { DateTime } from 'luxon'
import { type Address, erc20Abi, getAddress, zeroAddress } from 'viem'
import {
  configMap,
  coreDb,
  filterRunChainIds,
  isLocalRun,
  ponderDb,
  type VolumeCronChainId,
  zVolumeCronSupportedChainIds,
} from './config'
import type { Entry, TokenPrice, TokenPriceInput } from './graph'
import { getTokenPrice, getTokenPrices } from './graph/price'
import type { TimeUnit } from './types'
import { getDateBucketPonder, getInsertDetails } from './Utils'

export const getAssetVolume = async (
  start: number,
  end: number,
  interval: TimeUnit,
  clause?: SQL,
) => {
  const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)

  const [errorToken, tokenResult] = await safeTry(
    ponderDb
      .select({
        dateBucketSql,
        chainId: obRouterSwap.chainId,
        token: obRouterSwap.outputToken,
        totalVolume: sum(obRouterSwap.amountOut),
      })
      .from(obRouterSwap)
      .where(
        and(
          gt(obRouterSwap.timestamp, new Date(start)),
          lt(obRouterSwap.timestamp, new Date(end)),
          gt(obRouterSwap.amountOut, 0n),
          ne(obRouterSwap.outputToken, zeroAddress), // Exclude native
          clause,
        ),
      )
      .groupBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.chainId)
      .orderBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.chainId),
  )

  const [errorNative, nativeResult] = await safeTry(
    ponderDb
      .select({
        dateBucketSql,
        chainId: obRouterSwap.chainId,
        token: obRouterSwap.outputToken,
        totalVolume: sum(obRouterSwap.amountOut),
      })
      .from(obRouterSwap)
      .where(
        and(
          gt(obRouterSwap.timestamp, new Date(start)),
          lt(obRouterSwap.timestamp, new Date(end)),
          gt(obRouterSwap.amountOut, 0n),
          eq(obRouterSwap.outputToken, zeroAddress),
          clause,
        ),
      )
      .groupBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.chainId)
      .orderBy(dateBucketSql, obRouterSwap.outputToken, obRouterSwap.chainId), // only native
  )

  if (errorNative) return safeError(errorNative)
  if (errorToken) return safeError(errorToken)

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
      address: isNative
        ? WNATIVE[token.networkId as VolumeCronChainId].address
        : token.address,
      networkId: token.networkId,
      timestamp: token.timestamp,
    })),
  )

  if (allPricesError) return safeError(allPricesError)
  const allEntries = allPrices.map((price, i) => ({
    price: price,
    token: tokens[i],
  }))

  const fallbackEntries = await Promise.all(
    allEntries.map(async (entry: Entry) => {
      const tokenAddress = getAddress(entry.token.address)
      const codexPrice = Number(entry.price?.priceUsd!)

      if (entry.price && codexPrice > 10e12) entry.price = null
      if (entry.price !== null) return entry

      if (codexPrice >= 10e12) {
        logger.warning(
          `[Volume Cron]: unexpected large codex price for ${tokenAddress} ${codexPrice}`,
        )
      }
      logger.warning(
        `[Volume Cron]: invalid or missing codex price for ${entry.token.address}`,
      )

      const [error, fallbackPrice] = await getTokenPrice(tokenAddress)
      if (error || !fallbackPrice) {
        logger.warning(
          `[Volume Cron]: no router price for ${tokenAddress}`,
          error,
        )
        return entry
      }

      // log bad prices for sentry
      if (Number(fallbackPrice) >= 10e12) {
        logger.warning(
          `[Volume Cron]: unexpected large router price for ${tokenAddress} ${fallbackPrice}`,
        )
        return entry
      }

      entry.price = {
        priceUsd: Number(fallbackPrice),
        networkId: entry.token.networkId,
        address: entry.token.address,
      }

      return entry
    }),
  )

  const validEntries = fallbackEntries.filter(
    (entry): entry is { price: TokenPrice; token: TokenPriceInput } =>
      entry.price !== null,
  )

  if (validEntries.length < tokens.length) {
    const invalidEntries = fallbackEntries
      .filter((entry) => entry.price === null)
      .map(({ token }) => token.address)

    const date = new Date(validEntries[0].token.timestamp * 1000)
    logger.warning(
      `Prices not found for ${invalidEntries.length} tokens ${date}`,
      {
        invalidEntries,
      },
    )
  }

  const groupedAddresses = _.group(
    validEntries.map(({ price }) => price),
    ({ networkId }) => networkId as VolumeCronChainId,
  )

  const decimalsPerChain = await Promise.all(
    Object.values(zVolumeCronSupportedChainIds.enum).map(async (chainId) => {
      if (!groupedAddresses[chainId]) return { chainId, results: [] }
      const results = await configMap[chainId].client.multicall({
        contracts: groupedAddresses[chainId].map((addressObj) => ({
          allowFailure: false,
          batchSize: 0,
          address: addressObj.address as Address,
          abi: erc20Abi,
          functionName: 'decimals',
          args: [],
        })),
      })
      return { chainId, results }
    }),
  )

  for (const { results } of decimalsPerChain) {
    for (const result of results) {
      if (result.status === 'failure') {
        return safeError(new Error('Decimals call failed'))
      }
    }
  }

  const decimalsMap = new Map<string, number>()
  decimalsPerChain.forEach(({ chainId, results }) => {
    if (groupedAddresses[chainId]) {
      groupedAddresses[chainId].forEach((addressObj, index) => {
        const address = addressObj.address
        const decimal = Number(results[index].result)
        decimalsMap.set(`${chainId}-${address}`, decimal)
      })
    }
  })

  return safeResult(
    validEntries.map(({ price, token }) => {
      const priceBN = new BigNumber(price.priceUsd)
      const address = token.address
      const chainId = price.networkId
      const decimal = decimalsMap.get(`${chainId}-${address}`)
      const decimals = decimal !== undefined ? Number(decimal) : 18

      const totalVolume = priceBN
        .multipliedBy(token.volume)
        .dividedBy(10 ** decimals)

      return {
        address: isNative ? zeroAddress : (address as Address),
        networkId: price.networkId,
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
    filterRunChainIds(),
  )
  if (volumesError) {
    logger.error(
      `[Volume Cron Error]: ${volumesError.message} ${startTime}`,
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
  logger.info(
    `Added entries for ${prices.length} assets ${new Date(prices[0].timestamp * 1000)}`,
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
