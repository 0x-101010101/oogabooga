import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { type CoreDb, coreSchema } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph'
import type { ExtractorSupportedChainId } from '@oogabooga/graph/config'
import type { PonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { BigNumber } from 'bignumber.js'
import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  gt,
  gte,
  or,
  sql,
  sum,
} from 'drizzle-orm'
import { type Address, type Hex, zeroAddress } from 'viem'
import {
  CHAIN_ID,
  OB_VOLUME_ADDRESS_BLACKLIST,
  ROUTER_URL,
  TOKENS_URL,
  VOLUME_ANALYTICS_START_TIME,
} from '../config'
import type { CurrencyVolumeStats, TimeUnit } from '../types'
import { getDateBucketPonder } from './helper'

const inMemoryCache: {
  tokenList: Awaited<
    ReturnType<(typeof tokenListAPIClient)['token-list']['tokens']['get']>
  >['data']
} = {
  tokenList: null,
}
const OLD_NATIVE_ADDRESS = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'
const token = sql<Address>`CASE WHEN ${obRouterSwap.outputToken} = ${OLD_NATIVE_ADDRESS} THEN ${zeroAddress} ELSE ${obRouterSwap.outputToken} END`

const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)
const tokenListAPIClient = edenTreaty<TokenListAPI>(TOKENS_URL)

export class SwapAnalytics {
  constructor(
    private readonly coreDb: CoreDb,
    private readonly ponderDb: PonderDb,
    private readonly chainId: ExtractorSupportedChainId,
  ) {}

  async getTotalPositiveSlippageOfKnownTokens() {
    const results = await this.ponderDb
      .select({
        total: sum(obRouterSwap.slippage),
        token,
      })
      .from(obRouterSwap)
      .where(
        and(
          gt(obRouterSwap.slippage, 0n),
          eq(obRouterSwap.chainId, this.chainId),
        ),
      )
      .groupBy(obRouterSwap.outputToken)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    return _.sum(
      results.map(
        (result) =>
          SwapAnalytics.getTokenWithPrice(
            tokenPrices,
            result.token,
            BigInt(result.total ?? 0),
          ) ?? 0,
      ),
    )
  }

  async getTotalVolumeOfKnownTokens() {
    if (CHAIN_ID !== ChainId.BERACHAIN) {
      return await this.getTotalVolumeOfKnownTokensOld()
    }
    const historicalVolumeResults = await this.coreDb
      .select({
        asset: coreSchema.dailyVolume.asset_address,
        totalVolume: sum(coreSchema.dailyVolume.total_volume),
        date: coreSchema.dailyVolume.date,
      })
      .from(coreSchema.dailyVolume)
      .where(eq(coreSchema.dailyVolume.chain_id, CHAIN_ID.toString()))
      .groupBy(
        coreSchema.dailyVolume.asset_address,
        coreSchema.dailyVolume.total_volume,
        coreSchema.dailyVolume.date,
      )
      .orderBy(desc(coreSchema.dailyVolume.date))

    const currentTimestamp = historicalVolumeResults[0].date
    const histrocialVolume = historicalVolumeResults.reduce((acc, row) => {
      if (OB_VOLUME_ADDRESS_BLACKLIST.includes(row.asset)) return acc
      return acc + Number(row.totalVolume)
    }, 0)

    const currentVolume =
      await this.getTotalVolumeByCurrentInterval(currentTimestamp)

    return Number(currentVolume) + histrocialVolume
  }

  private async getTotalVolumeByCurrentInterval(
    timestamp: Date,
    interval: TimeUnit = 'hour',
    currency: 'USD' | 'NATIVE' = 'NATIVE',
  ) {
    const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)
    const results = await this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        total: sum(obRouterSwap.amountOut),
        token,
      })
      .from(obRouterSwap)
      .where(
        and(
          gt(obRouterSwap.timestamp, new Date(timestamp)),
          eq(obRouterSwap.chainId, this.chainId),
        ),
      )
      .groupBy(obRouterSwap.outputToken, obRouterSwap.timestamp)

    const tokenPrices = await SwapAnalytics.getTokenPrices(currency)
    if (!tokenPrices) {
      return
    }

    return _.sum(
      results
        .map(
          (result) =>
            SwapAnalytics.getTokenWithPrice(
              tokenPrices,
              result.token,
              BigInt(result.total ?? 0n),
            ) ?? 0,
        )
        // no price should be this big
        .filter((price) => price < 10 * 10 ** 12),
    )
  }

  async getTotalVolumeByToken(
    interval: TimeUnit,
  ): Promise<CurrencyVolumeStats[] | undefined> {
    if (CHAIN_ID !== ChainId.BERACHAIN) {
      return await this.getTotalVolumeByTokenOld(interval)
    }
    const twentyFourHoursAgo = sql`NOW() - INTERVAL '24 HOURS'`
    const dateBucketSql = getDateBucketPonder(
      interval,
      coreSchema.dailyVolume.date,
    )
    const historicalResults = await this.coreDb
      .select({
        totalVolume: sum(coreSchema.dailyVolume.total_volume),
        last24hVolume: sum(
          sql`CASE WHEN (${coreSchema.dailyVolume.date}) >= ${twentyFourHoursAgo} THEN ${coreSchema.dailyVolume.total_volume} ELSE 0 END`,
        ),
        dateBucket: dateBucketSql,
        token: coreSchema.dailyVolume.asset_address,
      })
      .from(coreSchema.dailyVolume)
      .where(
        and(
          gte(
            coreSchema.dailyVolume.date,
            new Date(VOLUME_ANALYTICS_START_TIME),
          ),
          eq(coreSchema.dailyVolume.chain_id, CHAIN_ID.toString()),
        ),
      )
      .groupBy(dateBucketSql, coreSchema.dailyVolume.asset_address)
      .orderBy(dateBucketSql, coreSchema.dailyVolume.asset_address)

    if (historicalResults.length === 0) return []
    let totalVolume = historicalResults

    if (interval === 'hour') {
      const currentTimestamp =
        historicalResults[historicalResults.length - 1].dateBucket

      const currentVolume = await this.getTotalVolumeByTokenByCurrentInterval(
        currentTimestamp,
        interval,
      )
      totalVolume = currentVolume
        ? [...historicalResults, ...currentVolume]
        : totalVolume
    }

    const tokenMap = await SwapAnalytics.getTokenPrices()
    if (!tokenMap) {
      return
    }
    // filtering out tokens that are not in out token list
    // as the tickers dont appear on our FE charts otherwise
    // NOTE this does not affect the totalVolume calcs
    return totalVolume
      .filter((e) => !OB_VOLUME_ADDRESS_BLACKLIST.includes(e.token))
      .map((e) => ({
        ...e,
        totalVolume: Number(e.totalVolume),
        last24hVolume: Number(e.last24hVolume),
      }))
  }

  private async getTotalVolumeByTokenByCurrentInterval(
    timestamp: Date,
    interval: TimeUnit = 'hour',
  ) {
    const twentyFourHoursAgo = sql`NOW() - INTERVAL '24 HOURS'`
    const dateBucketSql = getDateBucketPonder(
      interval,
      coreSchema.dailyVolume.date,
    )
    const results = await this.coreDb
      .select({
        dateBucket: dateBucketSql,
        token: coreSchema.dailyVolume.asset_address,
        totalVolume: sum(coreSchema.dailyVolume.total_volume),
        last24hVolume: sum(
          sql`CASE WHEN (${coreSchema.dailyVolume.date}) >= ${twentyFourHoursAgo} THEN ${coreSchema.dailyVolume.total_volume} ELSE 0 END`,
        ),
      })
      .from(coreSchema.dailyVolume)
      .where(
        and(
          gte(coreSchema.dailyVolume.date, new Date(timestamp)),
          eq(coreSchema.dailyVolume.chain_id, CHAIN_ID.toString()),
        ),
      )
      .groupBy(dateBucketSql, coreSchema.dailyVolume.asset_address)
      .orderBy(dateBucketSql, coreSchema.dailyVolume.asset_address)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    return results
      .map((res) => ({ ...res }))
      .filter(
        (entry) => !!entry.totalVolume && tokenPrices.get(entry.token) !== null,
      )
  }

  async getTotalVolumeOfKnownTokensOld(currency: 'USD' | 'NATIVE' = 'NATIVE') {
    const results = await this.ponderDb
      .select({
        total: sum(obRouterSwap.amountOut),
        token,
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))
      .groupBy(obRouterSwap.outputToken)

    const tokenPrices = await SwapAnalytics.getTokenPrices(currency)
    if (!tokenPrices) {
      return
    }

    return _.sum(
      results.map(
        (result) =>
          SwapAnalytics.getTokenWithPrice(
            tokenPrices,
            result.token,
            BigInt(result.total ?? 0n),
          ) ?? 0,
      ),
    )
  }

  async getTotalVolumeByTokenOld(interval: TimeUnit) {
    const dateBucketSql = getDateBucketPonder(interval, obRouterSwap.timestamp)
    const results = await this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        token,
        totalVolume: sum(obRouterSwap.amountOut),
      })
      .from(obRouterSwap)
      .where(
        and(
          gte(obRouterSwap.timestamp, new Date(VOLUME_ANALYTICS_START_TIME)),
          eq(obRouterSwap.chainId, this.chainId),
        ),
      )
      .groupBy(dateBucketSql, obRouterSwap.outputToken)
      .orderBy(dateBucketSql, obRouterSwap.outputToken)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    return results
      .map((res) => ({
        ...res,
        totalVolume:
          SwapAnalytics.getTokenWithPrice(
            tokenPrices,
            res.token,
            BigInt(res.totalVolume ?? 0n),
          ) ?? 0,
      }))
      .filter((x) => !!x.totalVolume)
  }

  async getTransactionCount(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, obRouterSwap.timestamp)

    return this.ponderDb
      .select({
        dateBucket: dateBucket,
        totalTransactions: count(),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))
      .groupBy(dateBucket)
      .orderBy(dateBucket)
  }

  async getTransactionHistory(
    page: number,
    size: number,
    hash?: Hex,
    address?: Address,
    tokenFilter?: Address,
  ) {
    return this.ponderDb
      .select({
        sender: obRouterSwap.sender,
        inputToken: obRouterSwap.inputToken,
        inputAmount: obRouterSwap.inputAmount,
        outputToken: token,
        amountOut: obRouterSwap.amountOut,
        txHash: obRouterSwap.txnHash,
        blockNumber: obRouterSwap.blockNumber,
        timestamp: obRouterSwap.timestamp,
      })
      .from(obRouterSwap)
      .limit(size)
      .offset(page * size)
      .where(
        and(
          tokenFilter
            ? or(
                eq(obRouterSwap.inputToken, tokenFilter),
                eq(obRouterSwap.outputToken, tokenFilter),
              )
            : undefined,
          hash ? eq(obRouterSwap.txnHash, hash) : undefined,
          address ? eq(obRouterSwap.sender, address) : undefined,
          eq(obRouterSwap.chainId, this.chainId),
        ),
      )
      .orderBy(desc(obRouterSwap.blockNumber))
  }

  async getLandingPageStats() {
    const userQuery = this.ponderDb
      .select({
        totalUsers: countDistinct(obRouterSwap.sender),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))

    const [[{ totalUsers }], totalVolume] = await Promise.all([
      userQuery.execute(),
      this.getTotalVolumeOfKnownTokens(),
    ])

    if (!totalVolume) {
      logger.error('Landing page stats failed to get')
      return null
    }

    return {
      totalUsers,
      totalVolume,
    }
  }

  getTotalUsers(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, obRouterSwap.timestamp)

    return this.ponderDb
      .select({
        dateBucket: dateBucket,
        totalUsers: countDistinct(obRouterSwap.sender),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))
      .groupBy(dateBucket)
      .orderBy(desc(dateBucket))
  }

  getNewUsers(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, obRouterSwap.timestamp)

    const firstActivity = this.ponderDb
      .select({
        userAddress: obRouterSwap.sender,
        firstActiveDate: sql<Date>`MIN(${dateBucket})`.as('firstActiveDate'),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))
      .groupBy(obRouterSwap.sender)
      .as('firstActivity')

    return this.ponderDb
      .select({
        dateBucket: firstActivity.firstActiveDate,
        newUsers: count(firstActivity.userAddress),
      })
      .from(firstActivity)
      .groupBy(firstActivity.firstActiveDate)
      .orderBy(firstActivity.firstActiveDate)
  }

  getReturningUsers(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, obRouterSwap.timestamp)

    const userActivity = this.ponderDb
      .select({
        userAddress: obRouterSwap.sender,
        activityDate: dateBucket.as('activityDate'),
        activityNumber:
          sql`ROW_NUMBER() OVER (PARTITION BY ${obRouterSwap.sender} ORDER BY ${dateBucket})`.as(
            'activityNumber',
          ),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))
      .groupBy(obRouterSwap.sender, dateBucket)
      .as('userActivity')

    return this.ponderDb
      .select({
        dateBucket: userActivity.activityDate,
        returningUsers: countDistinct(userActivity.userAddress),
      })
      .from(userActivity)
      .where(gt(userActivity.activityNumber, 1))
      .groupBy(userActivity.activityDate)
      .orderBy(userActivity.activityDate)
  }

  async getGeneralStats() {
    const twentyFourHoursAgo = sql`NOW() - INTERVAL '24 HOURS'`
    const query = this.ponderDb
      .select({
        totalUsers: countDistinct(obRouterSwap.sender),
        totalTransactions: count(),
        last24hUsers: countDistinct(
          sql`CASE WHEN (${obRouterSwap.timestamp}) >= (${twentyFourHoursAgo}) THEN ${obRouterSwap.sender} END`,
        ),
        last24hTransactions: count(
          sql`CASE WHEN (${obRouterSwap.timestamp}) >= (${twentyFourHoursAgo}) THEN ${obRouterSwap.sender} END`,
        ),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))

    const [generalStats, volumeStats, tokenVolumeStats] = await Promise.all([
      query.execute(),
      this.getTotalVolumeOfKnownTokens(),
      this.getTotalVolumeByToken('hour'),
    ])

    if (!tokenVolumeStats) return

    const groupedTokenStats = _.group(tokenVolumeStats, (item) => item.token)
    const totalVolumesByToken = Object.keys(groupedTokenStats)
      .map((token) => {
        const entries = groupedTokenStats[token as Address]!
        const totalVolume = _.sum(entries, (entry) => Number(entry.totalVolume))
        const last24hVolume = _.sum(entries, (entry) =>
          Number(entry.last24hVolume),
        )
        return { token: token as Address, totalVolume, last24hVolume }
      })
      .filter((e) => !OB_VOLUME_ADDRESS_BLACKLIST.includes(e.token))

    return {
      ...generalStats[0],
      totalVolume: volumeStats,
      last24hVolume: _.sum(
        tokenVolumeStats.map((x) => Number(x.last24hVolume)),
      ),
      totalVolumesByToken: totalVolumesByToken,
    }
  }

  async getGeneralStatsOld() {
    const twentyFourHoursAgo = sql`NOW() - INTERVAL '24 HOURS'`

    const query = this.ponderDb
      .select({
        totalUsers: countDistinct(obRouterSwap.sender),
        totalTransactions: count(),
        last24hUsers: countDistinct(
          sql`CASE WHEN (${obRouterSwap.timestamp}) >= (${twentyFourHoursAgo}) THEN ${obRouterSwap.sender} END`,
        ),
        last24hTransactions: count(
          sql`CASE WHEN (${obRouterSwap.timestamp}) >= (${twentyFourHoursAgo}) THEN ${obRouterSwap.sender} END`,
        ),
      })
      .from(obRouterSwap)
      .where(eq(obRouterSwap.chainId, this.chainId))

    const volumeQuery = this.ponderDb
      .select({
        token,
        totalVolume: sum(obRouterSwap.amountOut),
        last24hVolume: sum(
          sql`CASE WHEN (${obRouterSwap.timestamp}) >= ${twentyFourHoursAgo} THEN ${obRouterSwap.amountOut} ELSE 0 END`,
        ),
      })
      .from(obRouterSwap)
      .where(
        and(
          gte(obRouterSwap.timestamp, new Date(VOLUME_ANALYTICS_START_TIME)),
          eq(obRouterSwap.chainId, this.chainId),
        ),
      )
      .groupBy(obRouterSwap.outputToken)

    const [tokenPrices, generalStats, volumeStats] = await Promise.all([
      SwapAnalytics.getTokenPrices('USD'),
      query.execute(),
      volumeQuery.execute(),
    ])
    if (!tokenPrices) {
      return null
    }
    let currencyVolumeStats = volumeStats
      .map((entry) => {
        const totalVolume = SwapAnalytics.getTokenWithPrice(
          tokenPrices,
          entry.token,
          BigInt(entry.totalVolume ?? 0),
        )
        if (totalVolume === null) {
          return null
        }
        return {
          ...entry,
          totalVolume,
          last24hVolume:
            SwapAnalytics.getTokenWithPrice(
              tokenPrices,
              entry.token,
              BigInt(entry.last24hVolume ?? 0),
            ) ?? 0,
        }
      })
      .filter((x) => !!x)

    // Combine multiple versions of the same native token
    const nativeTokens = currencyVolumeStats.filter(
      (x) => x.token === zeroAddress,
    )
    if (nativeTokens.length > 1) {
      const totalVolume = _.sum(nativeTokens.map((x) => x.totalVolume))
      const last24hVolume = _.sum(nativeTokens.map((x) => x.last24hVolume))
      currencyVolumeStats = currencyVolumeStats.filter(
        (x) => x.token !== zeroAddress,
      )
      currencyVolumeStats.push({
        token: zeroAddress,
        totalVolume,
        last24hVolume,
      })
    }

    return {
      ...generalStats[0],
      // totalVolume: _.sum(currencyVolumeStats.map((x) => x.totalVolume)),
      totalVolume: Math.max(
        112_391_886,
        _.sum(currencyVolumeStats.map((x) => x.totalVolume)),
      ), //todo change this once historic pricing is implemented
      last24hVolume: _.sum(currencyVolumeStats.map((x) => x.last24hVolume)),
      totalVolumesByToken: currencyVolumeStats,
    }
  }

  static async getTokenList() {
    if (!inMemoryCache.tokenList) {
      const { data, error } = await tokenListAPIClient['token-list'].tokens.get(
        {
          $query: {
            chainId: CHAIN_ID,
          },
        },
      )

      if (error) {
        logger.error('Error encountered while fetching token list', error)
        return null
      }

      inMemoryCache.tokenList = data
    }

    return inMemoryCache.tokenList
  }

  static async getTokenPrices(currency: 'USD' | 'NATIVE' = 'USD') {
    const [{ data: prices, error: pricesError }, tokenList] = await Promise.all(
      [
        routerAPIClient.route.price.v1.get({
          $query: {
            currency: currency,
            oldPrices: false,
          },
        }),
        this.getTokenList(),
      ],
    )

    if (pricesError) {
      logger.error('Error encountered while fetching prices', pricesError)
      return null
    }

    if (!tokenList) {
      logger.error('Token list is empty')
      return null
    }

    const tokenPrices = new Map<Address, { price: number; decimals: number }>()
    // Add native token artificially
    for (const token of tokenList) {
      const addr = token.address.toLowerCase() as Address
      const price = prices[addr]
      if (price) {
        tokenPrices.set(addr, { price, decimals: token.decimals })
      }
    }
    return tokenPrices
  }

  static getTokenWithPrice(
    tokenPrices: Map<Address, { price: number; decimals: number }>,
    token: Address,
    amount: bigint,
  ) {
    const tokenPrice = tokenPrices.get(token)
    if (!tokenPrice) {
      return null
    }

    return new BigNumber(tokenPrice.price)
      .multipliedBy(new BigNumber(amount.toString()))
      .dividedBy(10 ** tokenPrice.decimals)
      .toNumber()
  }
}
