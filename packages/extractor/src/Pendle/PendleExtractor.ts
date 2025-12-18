import {
  AddressMap,
  getBlockNumberCall,
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { z, zAddress } from '@oogabooga/core/zod'
import {
  containsTokens,
  PendleMarketPoolCode,
  PendleSYPoolCode,
  type Token,
} from '@oogabooga/graph'
import { routeGasEstimates } from '@oogabooga/graph/router'
import {
  type MarketState,
  PendleMarketRPool,
  PendleSYRPool,
  type RToken,
} from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  getAddress,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { PendleEvents } from './PendleEvents'
import { PendleFactoryV3Abi } from './PendleFactoryV3.abi'
import { PMarketABI } from './PMarket.abi'
import { PYAbi } from './PY.abi'

export type FactoryPendle = {
  pendleActiveMarketUrl: string
  routerStatic: Address
  marketFactory: Address
  // ms
  updateInterval: number
}

type ExtractorMarketState = Omit<MarketState, 'reserveFeePercent'>

type PMarket = {
  metadata: PMarketMetadata
  marketState: ExtractorMarketState
  // Track
  pyIndex: bigint
  lastUpdateAt: number
  latestBlockQuery: number
}

type PMarketMetadata = {
  market: Address
  sy: RToken
  pt: RToken
  underlying: RToken
  py: Address
}

export class PendleExtractor {
  readonly client: PublicClient
  readonly factory: FactoryPendle
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  private readonly memoryProfiler = new MemoryProfiler('PendleExtractor')

  markets = new AddressMap<PMarket>()
  reserveFeePercent?: number
  started = false

  constructor(
    client: PublicClient,
    factory: FactoryPendle,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter(PendleEvents, (logs) => {
      if (!logs) {
        logger.warning('PendleExt: Log collecting failed. Pools refetching')
        return this.updateMarkets()
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>

      for (const log of logs) {
        const eventType = this.processLog(log)
        eventTypeCount[eventType] += 1
      }

      const blockNumber =
        logs.length > 0
          ? Number(logs[logs.length - 1].blockNumber || 0)
          : '<undefined>'
      const { eventKnown, eventIgnore, eventUnknown, eventRemoved } =
        eventTypeCount
      const eventInfo = [
        eventKnown > 0 ? `${eventKnown} known` : '',
        eventIgnore > 0 ? `${eventIgnore} ignore` : '',
        eventUnknown > 0 ? `${eventUnknown} unknown` : '',
        eventRemoved > 0 ? `${eventRemoved} removed` : '',
      ]
        .filter((e) => e !== '')
        .join(', ')

      logger.info(
        `PendleExt: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  async updateMarkets() {
    const updates = await Promise.all(
      this.markets.values().map((m) => this.updateMarket(m)),
    )

    const failedUpdates = updates.filter(([err]) => err !== undefined)
    if (failedUpdates.length > 0) {
      logger.error(
        `PendleExt: Failed to update ${failedUpdates.length} markets`,
        undefined,
        {
          markets: failedUpdates.map(([market]) => market?.message),
        },
      )
      return false
    }

    return true
  }

  async updateReserveFeePercent() {
    const [err, reserveFeePercent] = await safeReliableTry(async () =>
      this.client.readContract({
        abi: PendleFactoryV3Abi,
        functionName: 'reserveFeePercent',
        address: this.factory.marketFactory,
      }),
    )
    if (err) {
      return safeError(err)
    }

    this.reserveFeePercent = reserveFeePercent
    return safeResult(reserveFeePercent)
  }

  async updateMarket(market: PMarket) {
    const [err, updatedMarket] = await this.fetchMarketOnChain(market.metadata)
    if (err) {
      return safeError(err)
    }

    this.markets.set(market.metadata.market, updatedMarket)
    return safeResult(updatedMarket)
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('PendleExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: PendleEvents,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'NewTreasuryAndFeeReserve': {
        if (!isAddressEqual(log.address, this.factory.marketFactory)) {
          // Ignore coming from unknown factory
          return 'eventIgnore'
        }
        if (log.removed) {
          this.updateReserveFeePercent()
          return 'eventRemoved'
        }

        this.reserveFeePercent = args.reserveFeePercent
        logger.warning('PendleExt: Manager updated', args.reserveFeePercent)
        return 'eventKnown'
      }
      case 'Mint': {
        const market = this.markets.get(log.address)
        if (!market) {
          logger.warning('PendleExt: Mint event from unknown market', { log })
          return 'eventUnknown'
        }
        if (log.removed) {
          this.updateMarket(market)
          return 'eventRemoved'
        }
        if (log.blockNumber <= market.latestBlockQuery) {
          return 'eventIgnore'
        }

        market.lastUpdateAt = Date.now()
        market.marketState.totalPt += args.netPtUsed
        market.marketState.totalSy += args.netSyUsed
        return 'eventKnown'
      }
      case 'Burn': {
        const market = this.markets.get(log.address)
        if (!market) {
          // There are too many collisions with other pools, so no need to log this
          return 'eventUnknown'
        }
        if (log.removed) {
          this.updateMarket(market)
          return 'eventRemoved'
        }
        if (log.blockNumber <= market.latestBlockQuery) {
          return 'eventIgnore'
        }

        market.lastUpdateAt = Date.now()
        market.marketState.totalPt -= args.netPtOut
        market.marketState.totalSy -= args.netSyOut
        return 'eventKnown'
      }
      case 'Swap': {
        const market = this.markets.get(log.address)
        if (!market) {
          logger.warning('PendleExt: Swap event from unknown market', { log })
          return 'eventUnknown'
        }
        if (log.removed) {
          this.updateMarket(market)
          return 'eventRemoved'
        }
        if (log.blockNumber <= market.latestBlockQuery) {
          return 'eventIgnore'
        }

        market.lastUpdateAt = Date.now()
        market.marketState.totalPt -= args.netPtOut
        market.marketState.totalSy -= args.netSyToReserve + args.netSyOut
        return 'eventKnown'
      }
      case 'UpdateImpliedRate': {
        const market = this.markets.get(log.address)
        if (!market) {
          logger.warning(
            'PendleExt: UpdateImpliedRate event from unknown market',
            { log },
          )
          return 'eventUnknown'
        }
        if (log.removed) {
          this.updateMarket(market)
          return 'eventRemoved'
        }

        market.lastUpdateAt = Date.now()
        market.marketState.lastLnImpliedRate = args.lnLastImpliedRate
        return 'eventKnown'
      }
      case 'NewInterestIndex': {
        const market = this.markets
          .values()
          .find((market) => isAddressEqual(market.metadata.py, log.address))

        if (!market) {
          logger.warning('PendleExt: NewInterestIndex event from unknown py', {
            log,
          })
          return 'eventUnknown'
        }
        if (log.removed) {
          this.updateMarket(market)
          return 'eventRemoved'
        }

        market.lastUpdateAt = Date.now()
        market.pyIndex = args.newIndex
        return 'eventKnown'
      }
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    const [err] = await this.addMarketsFromFactory()
    if (err) {
      throw err
    }

    this.checkPyIndexes()

    this.started = true

    logger.info(
      `PendleExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.markets.size} pools`,
    )
  }

  /**
   * pyIndex is a value that changes with the underlying token.
   * Each py token will have a different way of updating its index value
   * Thus the only way to keep values consistent is checking periodically.
   * The event NewInterestIndex updates this state, but only if an action has been carried out in the Market
   * If the market has been inactive for a long time, it is likely to have an outdated index value
   */
  private async checkPyIndexes() {
    // Only start after interval
    await Bun.sleep(this.factory.updateInterval)

    while (true) {
      let now = Date.now()

      const outdatedMarkets = this.markets
        .values()
        .filter(
          (market) =>
            // Avoid collision so give 500 buffer
            now - (market.lastUpdateAt - 500) > this.factory.updateInterval,
        )
        .toArray()

      const [err, pyIndexes] = await safeReliableTry(() =>
        this.client.multicall({
          allowFailure: false,
          contracts: outdatedMarkets.map(
            (m) =>
              ({
                abi: PYAbi,
                address: m.metadata.py,
                functionName: 'pyIndexCurrent',
              }) as const,
          ),
        }),
      )

      if (!err) {
        now = Date.now()
        for (const [m, pyIndex] of _.zip(outdatedMarkets, pyIndexes)) {
          const market = this.markets.get(m.metadata.market)
          if (market) {
            market.pyIndex = pyIndex
            market.lastUpdateAt = now
          }
        }
        logger.info(
          `PendleExt: Updated pyIndex for ${pyIndexes.length} markets`,
        )
      } else {
        logger.error(`PendleExt: Failed to update pyIndex for market ${err}`)
      }

      await Bun.sleep(this.factory.updateInterval)
    }
  }

  private async addMarketsFromFactory() {
    const [errReserveFeePer] = await this.updateReserveFeePercent()
    if (errReserveFeePer) {
      return safeError(errReserveFeePer)
    }

    const [err, metadata] = await this.fetchActiveMarketsMetadata()

    if (err) {
      return safeError(err)
    }

    const markets = await Promise.all(
      metadata.map(async (md) => this.fetchMarketOnChain(md)),
    )

    for (const [err, market] of markets) {
      if (err) {
        logger.error(`PendleExt: Failed to fetch market metadata`, err)
        continue
      }
      this.markets.set(market.metadata.market, market)
    }

    return safeResult(undefined)
  }

  private async fetchMarketOnChain(
    metadata: PMarketMetadata,
  ): SafePromise<PMarket> {
    // Fetch Market pools
    const [err, res] = await safeReliableTry(() =>
      this.client.multicall({
        allowFailure: false,
        contracts: [
          {
            abi: PMarketABI,
            address: metadata.market,
            functionName: 'readState',
            args: [this.factory.routerStatic],
          },
          {
            abi: PYAbi,
            address: metadata.py,
            functionName: 'pyIndexCurrent',
          },
          getBlockNumberCall(this.client),
        ],
      }),
    )
    if (err) {
      logger.error(`PendleExt: Failed to fetch market metadata`, err)
      return safeError(err)
    }
    const [marketInfo, pyIndexCurrent, blockNumber] = res

    return safeResult({
      metadata,
      marketState: {
        totalSy: marketInfo.totalSy,
        totalPt: marketInfo.totalPt,
        scalarRoot: marketInfo.scalarRoot,
        reserveFeePercent: marketInfo.reserveFeePercent,
        lnFeeRateRoot: marketInfo.lnFeeRateRoot,
        lastLnImpliedRate: marketInfo.lastLnImpliedRate,
        expiry: marketInfo.expiry,
      },
      pyIndex: pyIndexCurrent,
      latestBlockQuery: Number(blockNumber),
      lastUpdateAt: Date.now(),
    })
  }

  private async fetchActiveMarketsMetadata(): SafePromise<
    PMarketMetadata[],
    Error
  > {
    const zPendleAddress = z
      .string()
      .transform((x) => getAddress(x.split('-')[1]))

    const [err, res] = await reliableFetchJson(
      z.object({
        markets: z
          .object({
            address: zAddress,
            pt: zPendleAddress,
            sy: zPendleAddress,
            yt: zPendleAddress,
            underlyingAsset: zPendleAddress,
          })
          .array(),
      }),
      new Request(this.factory.pendleActiveMarketUrl),
    )

    if (err) {
      logger.error(`PendleExt: Failed to fetch market metadata`, err)
      return safeError(err)
    }

    // Need to ensure all tokens are in bases
    const markets = (
      await Promise.all(
        res.markets.map(async (market) => {
          const pt = await this.tokenManager.findToken(market.pt)
          // TODO: consider what to do if tokens not found
          if (!pt) {
            logger.warning(`PendleExt: Pt token not found ${market.pt}`, err)
            return undefined
          }
          const sy = await this.tokenManager.findToken(market.sy)
          if (!sy) {
            logger.warning(`PendleExt: Sy token not found ${market.sy}`, err)
            return undefined
          }
          const underlying = await this.tokenManager.findToken(
            market.underlyingAsset,
          )
          if (!underlying) {
            logger.warning(
              `PendleExt: Underlying token not found ${market.underlyingAsset}`,
              err,
            )
            return undefined
          }

          return {
            market: market.address,
            pt: pt.toRToken,
            sy: sy.toRToken,
            py: market.yt,
            underlying: underlying.toRToken,
          }
        }),
      )
    ).filter((x) => x !== undefined)

    return safeResult(markets)
  }

  // Initialize curr timestamp now
  private getPools(
    market: PMarket,
  ): [PendleSYPoolCode, PendleMarketPoolCode] | [] {
    if (!this.reserveFeePercent) {
      logger.error('reserveFeePercent not initialized')
      return []
    }
    return [
      new PendleSYPoolCode(
        new PendleSYRPool({
          address: market.metadata.py,
          token0: market.metadata.underlying,
          token1: market.metadata.sy,
          fee: 0,
          swapGasCostBuy: routeGasEstimates.PENDLE_SY_DEPOSIT,
          swapGasCostSell: routeGasEstimates.PENDLE_SY_REDEEM,
        }),
      ),
      new PendleMarketPoolCode(
        new PendleMarketRPool({
          address: market.metadata.market,
          token0: market.metadata.sy,
          token1: market.metadata.pt,
          pyIndex: market.pyIndex,
          currTimestamp: Math.floor(Date.now() / 1000),
          marketState: {
            ...market.marketState,
            reserveFeePercent: this.reserveFeePercent,
          },
        }),
      ),
    ]
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: (PendleMarketPoolCode | PendleSYPoolCode)[]
    fetching: Promise<PendleMarketPoolCode | PendleSYPoolCode>[]
  } {
    const pools = this.markets
      .values()
      .flatMap((market) => {
        const { pt, sy, underlying } = market.metadata
        if (
          containsTokens(tokens0, [pt, sy, underlying]) &&
          containsTokens(tokens1, [pt, sy, underlying])
        )
          return this.getPools(market)
        if (
          containsTokens(tokens1, [pt, sy, underlying]) &&
          containsTokens(tokens0, [pt, sy, underlying])
        )
          return this.getPools(market)

        return []
      })
      .toArray()

    return {
      prefetched: pools,
      // Not going to fetch on-demand
      fetching: [],
    }
  }

  getCurrentPoolCodes(): (PendleMarketPoolCode | PendleSYPoolCode)[] {
    return this.markets
      .values()
      .flatMap((m) => this.getPools(m))
      .toArray()
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.markets.size)
  }

  getDetailedMemoryAnalysis() {
    const markets = this.markets.values().toArray()

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.markets.size,
      this.started
        ? {
            active: markets.length,
            outdated: markets.filter(
              (m) =>
                Date.now() - (m.lastUpdateAt - 500) >
                this.factory.updateInterval,
            ).length,
          }
        : { loading: markets.length },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
