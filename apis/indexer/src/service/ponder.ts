import { toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { isPromiseRejected } from '@oogabooga/graph'
import type { PonderDb } from '@oogabooga/ponder'
import {
  burnAction,
  mintAction,
  obTradingLedgerBalance,
  obTradingLedgerRegistration,
  obTradingLedgerSwap,
  oogaBuck,
} from '@oogabooga/ponder/schema'
import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  min,
  ne,
  sql,
  sum,
} from 'drizzle-orm'
import { type Address, zeroAddress } from 'viem'
import {
  COMPETITION_END_TIME,
  OB_TRADING_DISTRIBUTION_AMOUNT,
  POWER_HOUR_START_TIME,
} from '../config'
import type { TimeUnit } from '../types'
import { SwapAnalytics } from './analytics'
import { getDateBucketPonder } from './helper'
import { getTwitterProfilePicturesCached } from './twitter'

type OBTradingStatus = 'Super Bera' | 'Gud Bera' | 'None'

export class TradingCompetitionAnalytics {
  constructor(
    private readonly ponderDb: PonderDb,
    private readonly contractFilter: Address,
  ) {}

  // TODO add support for different contracts prod and dev
  async getUserStats(player: Address) {
    const [beraBalance, totalVolumeUsd] = await Promise.all([
      this.getUserBeraBalance(player),
      this.getUserTotalUSDVolume(player),
    ])
    if (beraBalance === undefined || totalVolumeUsd === undefined) {
      return
    }
    return {
      beraBalance: beraBalance.balance,
      position: Number(beraBalance.position),
      totalVolumeUsd: totalVolumeUsd,
    }
  }

  // TODO add support for different contracts prod and dev
  async getLeaderboard(facusPlayer: Address, page = 0, size = 50) {
    const focusPlayerAddress = toLowerCaseAddress(facusPlayer)

    const { items, count } = await this.getBERABalanceOfPlayers(
      page,
      size,
      focusPlayerAddress,
    )

    const playersAddresses = items.map(({ player }) => player)

    const [totalVolume = [], totalUsdBalance = [], latestThreeSwaps] =
      await Promise.all([
        this.getTotalUSDVolumeOfPlayers(playersAddresses),
        this.getTotalUSDBalanceOfPlayers(playersAddresses),
        this.getLatestThreeSwapsOfPlayers(playersAddresses),
      ])
    const players = new Map<
      Address,
      {
        position?: number
        beraBalance?: bigint
        totalVolumeUsd?: number
        totalBalanceUsd?: number
        username?: string
        status?: OBTradingStatus
        profileImageUrl?: string
        latestThreeSwaps: {
          tokenIn: Address
          tokenOut: Address
          blockNumber: number
          txnHash: string
        }[]
      }
    >()

    for (const {
      player,
      balance,
      position,
      username,
      startingBalance,
    } of items) {
      const x = players.get(player)
      const status: OBTradingStatus = (() => {
        switch (startingBalance) {
          case OB_TRADING_DISTRIBUTION_AMOUNT['SuperBera']:
            return 'Super Bera'
          case OB_TRADING_DISTRIBUTION_AMOUNT['GudBera']:
            return 'Gud Bera'
          default:
            return 'None'
        }
      })()
      players.set(player, {
        ...x,
        latestThreeSwaps: [],
        position: Number(position),
        status,
        beraBalance: balance,
        username,
      })
    }

    for (const { player, totalVolumeUsd } of totalVolume) {
      if (player) {
        const x = players.get(player)
        players.set(player, {
          ...x,
          latestThreeSwaps: [],
          totalVolumeUsd,
        })
      } else {
        logger.warning('Player is undefined on totalVolumeUsd', {
          player,
          totalVolumeUsd,
        })
      }
    }

    for (const { player, totalBalanceUsd } of totalUsdBalance) {
      if (player) {
        const x = players.get(player)
        players.set(player, {
          ...x,
          latestThreeSwaps: [],
          totalBalanceUsd,
        })
      } else {
        logger.warning('Player is undefined on totalBalanceUsd', {
          player,
          totalBalanceUsd,
        })
      }
    }

    for (const { player, ...args } of latestThreeSwaps) {
      const entry = players.get(player)
      if (entry) {
        entry.latestThreeSwaps.push(args)
      } else {
        logger.warning('Player not found', { player, args })
      }
    }

    // Populate profile images
    const usernames = Array.from(players.values())
      .map((x) => x.username)
      .filter((x) => x !== undefined)
    const twitterProfileUrls = await getTwitterProfilePicturesCached(usernames)

    return {
      results: [
        ...players.entries().map(([player, entry]) => ({
          ...entry,
          address: player,
          profileImageUrl:
            entry.username && twitterProfileUrls.get(entry.username),
          latestThreeSwaps: entry.latestThreeSwaps.sort(
            (a, b) => b.blockNumber - a.blockNumber,
          ),
          isFocusedPlayer: facusPlayer && player === focusPlayerAddress,
        })),
      ],
      count,
    }
  }

  private async getUserBeraBalance(player: Address) {
    const position =
      sql<string>`rank() over (order by (${obTradingLedgerBalance.balance}, ${obTradingLedgerBalance.blockNumberUpdated}) desc)`.as(
        'position',
      )
    const subquery = this.ponderDb
      .select({
        balance: obTradingLedgerBalance.balance,
        position,
        player: obTradingLedgerBalance.player,
      })
      .from(obTradingLedgerBalance)
      .where(
        and(
          eq(obTradingLedgerBalance.token, zeroAddress),
          eq(obTradingLedgerBalance.contract, this.contractFilter),
        ),
      )
      .as('ranking')

    const res = await this.ponderDb
      .select({
        balance: subquery.balance,
        position: subquery.position,
      })
      .from(subquery)
      .where(eq(subquery.player, player))

    if (!res[0]) {
      return undefined
    }

    return res[0]
  }

  private async getUserTotalUSDVolume(player: Address) {
    const tokenVolumes = await this.ponderDb
      .select({
        token: obTradingLedgerSwap.outputToken,
        volume: sum(obTradingLedgerSwap.outputAmount),
      })
      .from(obTradingLedgerSwap)
      .where(
        and(
          eq(obTradingLedgerSwap.player, player),
          eq(obTradingLedgerSwap.contract, this.contractFilter),
        ),
      )
      .groupBy(obTradingLedgerSwap.outputToken)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const tokenVolumesUsd = tokenVolumes.map((x) => {
      const volumeUsd = SwapAnalytics.getTokenWithPrice(
        tokenPrices,
        x.token,
        BigInt(x.volume ?? 0n),
      )
      return {
        ...x,
        volumeUsd,
      }
    })

    return _.sum(tokenVolumesUsd.map(({ volumeUsd }) => volumeUsd ?? 0))
  }

  private async getBERABalanceOfPlayers(
    page: number,
    pageSize: number,
    focusPlayer?: Address,
  ) {
    const where = [
      eq(obTradingLedgerBalance.token, zeroAddress),
      eq(obTradingLedgerBalance.contract, this.contractFilter),
      eq(obTradingLedgerRegistration.contract, this.contractFilter),
    ]

    const rankedPlayersQuery = this.ponderDb
      .select({
        player: obTradingLedgerBalance.player,
        balance: obTradingLedgerBalance.balance,
        position:
          sql<string>`rank() over (order by (${obTradingLedgerBalance.balance}, ${obTradingLedgerBalance.blockNumberUpdated}) desc)`.as(
            'position',
          ),
        username: obTradingLedgerRegistration.twitterUsername,
        startingBalance: obTradingLedgerRegistration.startingAmount,
      })
      .from(obTradingLedgerBalance)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerBalance.player, obTradingLedgerRegistration.player),
      )
      .where(and(...where))
      .as('ranked_players')

    let query
    let focusPlayerEntry = null

    if (!focusPlayer) {
      // If no focus player, simple pagination
      query = this.ponderDb
        .select()
        .from(rankedPlayersQuery)
        .orderBy(desc(rankedPlayersQuery.balance))
        .limit(pageSize)
        .offset(page * pageSize)
    } else {
      // Get focus player entry with correct global position
      focusPlayerEntry = (
        await this.ponderDb
          .select()
          .from(rankedPlayersQuery)
          .where(eq(rankedPlayersQuery.player, focusPlayer))
      )[0]

      const adaptedPageSize = focusPlayerEntry ? pageSize - 1 : pageSize

      // Get paginated results excluding focus player
      query = this.ponderDb
        .select()
        .from(rankedPlayersQuery)
        .where(ne(rankedPlayersQuery.player, focusPlayer))
        .orderBy(desc(rankedPlayersQuery.balance))
        .limit(adaptedPageSize)
        .offset(page * adaptedPageSize)
    }

    const [paginatedResults, totalCount] = await Promise.all([
      query,
      this.ponderDb
        .select({ count: count() })
        .from(obTradingLedgerRegistration)
        .where(eq(obTradingLedgerRegistration.contract, this.contractFilter)),
    ])

    // Map results, maintaining the position from the rank() window function
    const items = focusPlayerEntry
      ? [focusPlayerEntry, ...paginatedResults]
      : paginatedResults

    return {
      items,
      count: totalCount[0].count,
    }
  }

  private async getTotalUSDVolumeOfPlayers(players: Address[]) {
    const playerTokenVolumes = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        token: obTradingLedgerSwap.outputToken,
        volume: sum(obTradingLedgerSwap.outputAmount),
      })
      .from(obTradingLedgerSwap)
      .where(
        and(
          eq(obTradingLedgerSwap.contract, this.contractFilter),
          inArray(obTradingLedgerSwap.player, players),
        ),
      )
      .groupBy(obTradingLedgerSwap.player, obTradingLedgerSwap.outputToken)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const playerTokenVolumesUsd = playerTokenVolumes.map((x) => {
      const volumeUsd = SwapAnalytics.getTokenWithPrice(
        tokenPrices,
        x.token,
        BigInt(x.volume ?? 0n),
      )
      return {
        ...x,
        volumeUsd,
      }
    })

    const groupByPlayerVolume = _.group(
      playerTokenVolumesUsd,
      ({ player }) => player,
    )
    return [
      ...Object.values(groupByPlayerVolume).map((tokens) => ({
        player: tokens?.at(0)?.player,
        totalVolumeUsd: tokens ? _.sum(tokens.map((x) => x.volumeUsd ?? 0)) : 0,
      })),
    ]
  }

  private async getTotalUSDBalanceOfPlayers(players: Address[]) {
    const playerTokenBalances = await this.ponderDb
      .select({
        player: obTradingLedgerBalance.player,
        token: obTradingLedgerBalance.token,
        balance: sum(obTradingLedgerBalance.balance),
      })
      .from(obTradingLedgerBalance)
      .where(
        and(
          eq(obTradingLedgerBalance.contract, this.contractFilter),
          inArray(obTradingLedgerBalance.player, players),
        ),
      )
      .groupBy(obTradingLedgerBalance.player, obTradingLedgerBalance.token)

    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const playerTokenBalancesUsd = playerTokenBalances.map((x) => {
      const volumeUsd = SwapAnalytics.getTokenWithPrice(
        tokenPrices,
        x.token,
        BigInt(x.balance ?? 0n),
      )
      return {
        ...x,
        volumeUsd,
      }
    })

    const groupByPlayerTotalBalance = _.group(
      playerTokenBalancesUsd,
      ({ player }) => player,
    )
    return [
      ...Object.values(groupByPlayerTotalBalance)
        .map((tokens) => ({
          player: tokens?.at(0)?.player,
          totalBalanceUsd: tokens
            ? _.sum(tokens.map((x) => x.volumeUsd ?? 0))
            : 0,
        }))
        .values(),
    ]
  }

  private async getLatestThreeSwapsOfPlayers(players: Address[]) {
    const rankedSwapsByBlockNumber = this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        tokenIn: obTradingLedgerSwap.inputToken,
        tokenOut: obTradingLedgerSwap.outputToken,
        txnHash: obTradingLedgerSwap.txnHash,
        blockNumber: obTradingLedgerSwap.blockNumber,
        swapRank:
          sql`row_number() over (partition by ${obTradingLedgerSwap.player} order by ${obTradingLedgerSwap.blockNumber} desc)`.as(
            'swapRank',
          ),
      })
      .from(obTradingLedgerSwap)
      .where(
        and(
          eq(obTradingLedgerSwap.contract, this.contractFilter),
          inArray(obTradingLedgerSwap.player, players),
        ),
      )
      .as('rankedSwapByBlockNumber')

    return this.ponderDb
      .select({
        player: rankedSwapsByBlockNumber.player,
        tokenIn: rankedSwapsByBlockNumber.tokenIn,
        tokenOut: rankedSwapsByBlockNumber.tokenOut,
        blockNumber: rankedSwapsByBlockNumber.blockNumber,
        txnHash: rankedSwapsByBlockNumber.txnHash,
      })
      .from(rankedSwapsByBlockNumber)
      .where(lte(rankedSwapsByBlockNumber.swapRank, 3))
      .orderBy(rankedSwapsByBlockNumber.blockNumber)
  }

  private async getBotTrader() {
    const consecutiveTradesQuery = this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        timestamp: obTradingLedgerSwap.timestamp,
        nextTimestamp:
          sql<bigint>`LEAD(${obTradingLedgerSwap.timestamp}) OVER (PARTITION BY ${obTradingLedgerSwap.player} ORDER BY ${obTradingLedgerSwap.timestamp})`.as(
            'next_timestamp',
          ),
        username: obTradingLedgerRegistration.twitterUsername,
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .as('consecutive_trades')

    const result = await this.ponderDb
      .select({
        player: consecutiveTradesQuery.player,
        username: consecutiveTradesQuery.username,
        streakCount: sql<number>`COUNT(*)`.as('streak_count'),
      })
      .from(consecutiveTradesQuery)
      .where(
        and(
          isNotNull(consecutiveTradesQuery.nextTimestamp),
          lte(
            sql`${consecutiveTradesQuery.nextTimestamp} - ${consecutiveTradesQuery.timestamp}`,
            60n,
          ),
        ),
      )
      .groupBy(consecutiveTradesQuery.player, consecutiveTradesQuery.username)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(1)

    return result[0]
  }

  private async first69696Trades() {
    const firstTo100Query = this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        tradeNumber:
          sql`ROW_NUMBER() OVER (PARTITION BY ${obTradingLedgerSwap.player} ORDER BY ${obTradingLedgerSwap.timestamp})`.as(
            'trade_number',
          ),
        timestamp: obTradingLedgerSwap.timestamp,
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .as('numbered_trades')

    const result = await this.ponderDb
      .select()
      .from(firstTo100Query)
      .where(gte(firstTo100Query.tradeNumber, 69696))
      .orderBy(asc(firstTo100Query.timestamp))
      .limit(1)

    return result[0]
  }

  private async largestTotalTradingVolume() {
    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const whenClauses = Array.from(tokenPrices.entries()).map(
      ([token, { price, decimals }]) =>
        sql` WHEN ${obTradingLedgerSwap.outputToken} = ${token} THEN CAST(${obTradingLedgerSwap.outputAmount} AS DECIMAL) / POWER(10, ${decimals}) * ${price}`,
    )
    // // Build the complete volume calculation using proper concatenation
    const volumeCalculation = sql`SUM(`
      .append(sql`CASE`)
      .append(sql.join(whenClauses))
      .append(sql` ELSE 0 END)`)

    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        totalVolumeUsd: volumeCalculation.as('total_volume_usd'),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(and(eq(obTradingLedgerSwap.contract, this.contractFilter)))
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .orderBy(desc(sql`total_volume_usd`))
      .limit(1)

    return result[0]
  }

  private async randomDrawFromNonTop50() {
    const rankedPlayersQuery = this.ponderDb
      .select({
        player: obTradingLedgerBalance.player,
        position:
          sql<number>`CAST(rank() over (order by (${obTradingLedgerBalance.balance}, ${obTradingLedgerBalance.blockNumberUpdated}) desc) AS INTEGER)`.as(
            'position',
          ),
        username: obTradingLedgerRegistration.twitterUsername,
      })
      .from(obTradingLedgerBalance)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerBalance.player, obTradingLedgerRegistration.player),
      )
      .where(
        and(
          eq(obTradingLedgerBalance.token, zeroAddress),
          eq(obTradingLedgerBalance.contract, this.contractFilter),
        ),
      )
      .as('ranked_players')

    return this.ponderDb
      .select({
        player: rankedPlayersQuery.player,
        username: rankedPlayersQuery.username,
        position: rankedPlayersQuery.position,
      })
      .from(rankedPlayersQuery)
      .where(gt(rankedPlayersQuery.position, 50))
      .orderBy(sql`RANDOM()`)
      .limit(4)
  }

  private async earlyBirdParticipant() {
    const firstTradePerPlayerQuery = this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        firstTradeTime: min(obTradingLedgerSwap.timestamp).as(
          'first_trade_time',
        ),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .orderBy(asc(sql`first_trade_time`))
      .limit(100)
      .as('first_trades')

    const result = await this.ponderDb
      .select()
      .from(firstTradePerPlayerQuery)
      .orderBy(sql`RANDOM()`)
      .limit(1)

    return result[0]
  }

  private async onePairWarrior() {
    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        balance: obTradingLedgerBalance.balance,
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .innerJoin(
        obTradingLedgerBalance,
        and(
          eq(obTradingLedgerSwap.player, obTradingLedgerBalance.player),
          eq(obTradingLedgerBalance.token, zeroAddress),
        ),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
        obTradingLedgerBalance.balance,
      )
      .having(
        eq(
          countDistinct(
            sql`CASE 
              WHEN ${obTradingLedgerSwap.inputToken} < ${obTradingLedgerSwap.outputToken} 
              THEN CONCAT(${obTradingLedgerSwap.inputToken}, '-', ${obTradingLedgerSwap.outputToken})
              ELSE CONCAT(${obTradingLedgerSwap.outputToken}, '-', ${obTradingLedgerSwap.inputToken})
            END`,
          ),
          1,
        ),
      )
      .orderBy(desc(obTradingLedgerBalance.balance))
      .limit(1)

    return result[0]
  }

  private async volumePowerHourChampion() {
    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const POWER_HOUR_END_TIME = POWER_HOUR_START_TIME + 60 * 60

    const powerHourStart = new Date(POWER_HOUR_START_TIME * 1000)
    const powerHourEnd = new Date(POWER_HOUR_END_TIME * 1000)

    const whenClauses = Array.from(tokenPrices.entries()).map(
      ([token, { price, decimals }]) =>
        sql` WHEN ${obTradingLedgerSwap.outputToken} = ${token} THEN CAST(${obTradingLedgerSwap.outputAmount} AS DECIMAL) / POWER(10, ${decimals}) * ${price}`,
    )

    const volumeCalculation = sql`SUM(`
      .append(sql`CASE`)
      .append(sql.join(whenClauses))
      .append(sql` ELSE 0 END)`)

    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        totalVolumeUsd: volumeCalculation.as('total_volume_usd'),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(
        and(
          eq(obTradingLedgerSwap.contract, this.contractFilter),
          gte(obTradingLedgerSwap.timestamp, powerHourStart),
          lt(obTradingLedgerSwap.timestamp, powerHourEnd),
        ),
      )
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .orderBy(desc(sql`total_volume_usd`))
      .limit(1)

    return result[0]
  }

  private async lateGameHustler() {
    const tokenPrices = await SwapAnalytics.getTokenPrices()
    if (!tokenPrices) {
      return
    }

    const oneDay = 24 * 60 * 60
    const final24HoursStart = new Date((COMPETITION_END_TIME - oneDay) * 1000)
    const competitionEnd = new Date(COMPETITION_END_TIME * 1000)

    const whenClauses = Array.from(tokenPrices.entries()).map(
      ([token, { price, decimals }]) =>
        sql` WHEN ${obTradingLedgerSwap.outputToken} = ${token} THEN CAST(${obTradingLedgerSwap.outputAmount} AS DECIMAL) / POWER(10, ${decimals}) * ${price}`,
    )
    // // Build the complete volume calculation using proper concatenation
    const volumeCalculation = sql`SUM(`
      .append(sql`CASE`)
      .append(sql.join(whenClauses))
      .append(sql` ELSE 0 END)`)

    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        totalVolumeUsd: volumeCalculation.as('total_volume_usd'),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(
        and(
          eq(obTradingLedgerSwap.contract, this.contractFilter),
          gte(obTradingLedgerSwap.timestamp, final24HoursStart),
          lt(obTradingLedgerSwap.timestamp, competitionEnd),
        ),
      )
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .orderBy(desc(sql`total_volume_usd`))
      .limit(1)

    return result[0]
  }

  private async mostTradesExecuted() {
    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        tradeCount: count(obTradingLedgerSwap.txnHash),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .orderBy(desc(count(obTradingLedgerSwap.txnHash)))
      .limit(1)

    return result[0]
  }

  private async luckyTrader() {
    const randomTrade = await this.ponderDb
      .select({
        timestamp: obTradingLedgerSwap.timestamp,
      })
      .from(obTradingLedgerSwap)
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .orderBy(sql`RANDOM()`)
      .limit(1)

    if (!randomTrade[0]?.timestamp) {
      throw new Error('Could not select random trade timestamp')
    }

    const targetDate = randomTrade[0].timestamp

    const result = await this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        timestamp: obTradingLedgerSwap.timestamp,
        targetMinute: sql<Date>`${targetDate}`.as('target_minute'),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(
        and(
          eq(obTradingLedgerSwap.contract, this.contractFilter),
          gte(obTradingLedgerSwap.timestamp, targetDate),
          lt(
            obTradingLedgerSwap.timestamp,
            new Date(targetDate.getTime() + 60 * 1000),
          ),
        ),
      )
      .orderBy(asc(obTradingLedgerSwap.timestamp))
      .limit(1)

    return result[0]
  }

  private async trader69() {
    const firstTradePerPlayerQuery = this.ponderDb
      .select({
        player: obTradingLedgerSwap.player,
        username: obTradingLedgerRegistration.twitterUsername,
        traderRank:
          sql<number>`ROW_NUMBER() OVER (ORDER BY MIN(${obTradingLedgerSwap.timestamp}))`.as(
            'trader_rank',
          ),
      })
      .from(obTradingLedgerSwap)
      .innerJoin(
        obTradingLedgerRegistration,
        eq(obTradingLedgerSwap.player, obTradingLedgerRegistration.player),
      )
      .where(eq(obTradingLedgerSwap.contract, this.contractFilter))
      .groupBy(
        obTradingLedgerSwap.player,
        obTradingLedgerRegistration.twitterUsername,
      )
      .as('trader_ranks')

    const result = await this.ponderDb
      .select({
        player: firstTradePerPlayerQuery.player,
        username: firstTradePerPlayerQuery.username,
      })
      .from(firstTradePerPlayerQuery)
      .where(eq(firstTradePerPlayerQuery.traderRank, 69))

    return result[0]
  }

  public async getStats() {
    const results = await Promise.allSettled([
      this.getBotTrader(),
      this.first69696Trades(),
      this.randomDrawFromNonTop50(),
      this.earlyBirdParticipant(),
      this.onePairWarrior(),
      this.mostTradesExecuted(),
      this.trader69(),
      this.lateGameHustler(),
      this.luckyTrader(),
      this.largestTotalTradingVolume(),
      this.volumePowerHourChampion(),
    ])

    const successfulResults = results.map((p) => {
      if (isPromiseRejected(p)) {
        logger.error('Query failed with the following reason: ', p.reason)
        return null
      }
      return p.value
    })

    const [
      botTrader,
      firstTo69696Trades,
      randomDrawfromNotTop50,
      earlyBirdParticipant,
      onePairWarrior,
      mostTradesExecuted,
      trader69,
      lateGameHustler,
      luckyTrader,
      largestTotalTradingVolume,
      volumePowerHourChampion,
    ] = await Promise.all(
      successfulResults.map(async (r) => {
        if (!r) {
          return null
        }

        if (!Array.isArray(r)) {
          const twitterProfileUrls = await getTwitterProfilePicturesCached([
            r.username,
          ])

          return {
            ...r,
            profileImageUrl: twitterProfileUrls.get(r.username),
          }
        } else {
          const twitterProfileUrls = await getTwitterProfilePicturesCached(
            r.map(({ username }) => username),
          )

          return r.map((e) => ({
            ...e,
            profileImageUrl: twitterProfileUrls.get(e.username),
          }))
        }
      }),
    )

    return {
      botTrader,
      firstTo69696Trades,
      randomDrawfromNotTop50,
      earlyBirdParticipant,
      onePairWarrior,
      mostTradesExecuted,
      trader69,
      lateGameHustler,
      luckyTrader,
      largestTotalTradingVolume,
      volumePowerHourChampion,
    }
  }
}

export class OogaBucksAnalytics {
  constructor(private readonly ponderDb: PonderDb) {}

  async getHolderAddresses() {
    const total = sum(
      sql`case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else -${oogaBuck.amount} end`,
    )
    return this.ponderDb
      .select({
        total,
        address: oogaBuck.address,
      })
      .from(oogaBuck)
      .groupBy(oogaBuck.address)
      .orderBy(desc(total))
      .having(({ total }) => gt(total, 0))
  }

  async getHoldersCumulative(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, oogaBuck.timestamp)

    const transactions = await this.ponderDb
      .select({
        address: oogaBuck.address,
        day: dateBucket,
        amount: sql<string>`sum(case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else -${oogaBuck.amount} end)`,
      })
      .from(oogaBuck)
      .groupBy(oogaBuck.address, dateBucket)
      .orderBy(dateBucket)

    if (transactions.length === 0) {
      return []
    }

    const days: { holders: number; date: Date }[] = []
    const holders = new Map<Address, bigint>()
    let prevDate = transactions[0].day

    const getCurrentHolders = () =>
      holders
        .values()
        .filter((v) => v > 0n)
        .toArray().length

    for (const { address, day, amount: _amount } of transactions) {
      const amount = BigInt(_amount)
      const holder = holders.get(address)
      if (holder === undefined) {
        holders.set(address, amount)
      } else {
        holders.set(address, holder + amount)
      }

      if (day !== prevDate) {
        days.push({ holders: getCurrentHolders(), date: prevDate })
        prevDate = day
      }
    }

    // Add last date if not added yet
    const lastTransaction = transactions.at(-1)
    if (lastTransaction) {
      days.push({ holders: getCurrentHolders(), date: lastTransaction.day })
    }

    return days
  }

  async getConvertTransactions() {
    return this.ponderDb
      .select({
        txHash: oogaBuck.txnHash,
        address: oogaBuck.address,
        amount: oogaBuck.amount,
        timestamp: oogaBuck.timestamp,
      })
      .from(oogaBuck)
      .orderBy(desc(oogaBuck.timestamp))
      .where(eq(oogaBuck.action, burnAction))
  }

  async getClaimTransactions() {
    return this.ponderDb
      .select({
        txHash: oogaBuck.txnHash,
        address: oogaBuck.address,
        amount: oogaBuck.amount,
        timestamp: oogaBuck.timestamp,
      })
      .from(oogaBuck)
      .orderBy(desc(oogaBuck.timestamp))
      .where(eq(oogaBuck.action, mintAction))
  }

  async getClaimVolume(interval: TimeUnit) {
    const dateBucket = getDateBucketPonder(interval, oogaBuck.timestamp)

    return this.ponderDb
      .select({
        dateBucket,
        totalVolume: sum(oogaBuck.amount),
      })
      .from(oogaBuck)
      .where(eq(oogaBuck.action, mintAction))
      .groupBy(dateBucket)
      .orderBy(dateBucket)
  }

  async getConvertVolume(interval: TimeUnit) {
    const dateBucketSql = getDateBucketPonder(interval, oogaBuck.timestamp)

    return this.ponderDb
      .select({
        dateBucket: dateBucketSql,
        totalVolume: sum(oogaBuck.amount),
      })
      .from(oogaBuck)
      .where(eq(oogaBuck.action, burnAction))
      .groupBy(dateBucketSql)
      .orderBy(dateBucketSql)
  }

  async getHoldingStats() {
    const [{ totalBurnVolume, totalMintVolume }] = await this.ponderDb
      .select({
        totalMintVolume: sum(
          sql`case when ${eq(oogaBuck.action, mintAction)} then ${oogaBuck.amount} else 0 end`,
        ),
        totalBurnVolume: sum(
          sql`case when ${eq(oogaBuck.action, burnAction)} then ${oogaBuck.amount} else 0 end`,
        ),
      })
      .from(oogaBuck)
    return {
      totalBurnVolume: totalBurnVolume ?? '0',
      totalMintVolume: totalMintVolume ?? '0',
      holdingAmount: (
        BigInt(totalMintVolume ?? 0) - BigInt(totalBurnVolume ?? 0)
      ).toString(),
      holdingRate: (totalMintVolume && totalBurnVolume
        ? Number(totalMintVolume) /
          (Number(totalBurnVolume) + Number(totalMintVolume))
        : 0
      ).toString(),
    }
  }
}
