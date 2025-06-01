import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { NablaPoolCode, type Token, containsToken } from '@oogabooga/graph'
import { NablaPoolCore, type NablaPoolState } from '@oogabooga/graph/tines'
import type { EventType, LogFilter2, TokenManager } from 'src'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  type Log,
  type PublicClient,
  decodeEventLog,
  isAddressEqual,
} from 'viem'

import type { z } from '@oogabooga/core/zod'
import {
  NablaCurveAbiItems,
  NablaEvents,
  NablaOracleAbiItems,
  NablaPortalAbiItems,
  NablaRouterAbiItems,
  NablaSwapPoolAbiItems,
} from './NablaAbiItems'
import type { NablaPriceWatcher } from './NablaPriceWatcher'
import type { AssetPrice, FactoryNabla, PriceFeedUpdateSchema } from './types'

const isKnownToken = <T extends { asset: Token | undefined }>(
  elem: T,
): elem is T & { asset: Token } => {
  return elem.asset !== undefined
}

// Oracle precision scaling factor (2^96)
export const PRICE_SCALING_FACTOR = BigInt(1e12)
export const FEE_PRECISION = BigInt(1e6)

export class NablaExtractor {
  readonly logPrefix = 'Nabla:'
  readonly client: PublicClient
  readonly factory: FactoryNabla
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  readonly priceWatcher: NablaPriceWatcher
  readonly acceptableStaleness = 1_500 // 1.5 s

  pools: AddressMap<NablaPoolState> = new AddressMap()
  priceFeedIdMap: Map<Hex, Address> = new Map()

  started = false

  constructor(
    client: PublicClient,
    factory: FactoryNabla,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
    priceWatcher: NablaPriceWatcher,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager
    this.priceWatcher = priceWatcher
    this.priceWatcher.addCallback(this.handlePriceUpdate)

    logFilter.addFilter(NablaEvents, (logs) => {
      if (!logs) {
        logger.warning(
          `${this.logPrefix} Log collecting failed. Pools refetching`,
        )
        return this.updateNablaState()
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
        `${this.logPrefix}: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: NablaEvents,
      data: log.data,
      topics: log.topics,
    })

    if (log.removed) {
      this.updateNablaState()
      return 'eventRemoved'
    }

    let eventType: EventType

    switch (eventName) {
      case 'ReserveUpdated': {
        eventType = this.updatePoolReserve(
          log.address,
          args.newReserve,
          args.newReserveWithSlippage,
          args.newTotalLiabilities,
        )
        break
      }
      case 'SwapFeesSet': {
        eventType = this.updatePoolFees(
          log.address,
          args.backstopFee + args.protocolFee,
          args.lpFee,
        )
        break
      }
      case 'AssetRegistered': {
        this.updateNablaState()
        eventType = 'eventKnown'
        break
      }
      case 'AssetUnregistered': {
        this.updateNablaState()
        eventType = 'eventKnown'
        break
      }
      case 'TokenRegistered': {
        eventType = 'eventKnown'
        if (this.priceFeedIdMap.has(args.priceFeedId)) {
          logger.debug(
            `Updating price feed id for token: ${args.token}, old id: ${this.priceFeedIdMap.get(args.priceFeedId)}, new id: ${args.priceFeedId}`,
          )
        }
        this.priceFeedIdMap.set(args.priceFeedId, args.token)
        logger.debug(
          `Price feed id set for token: ${args.token}, new id: ${args.priceFeedId}`,
        )
        break
      }
      default: {
        eventType = 'eventUnknown'
        break
      }
    }

    return eventType
  }

  private async updateNablaState() {
    const onChainData = await this.queryOnChainData()

    if (!onChainData) {
      logger.debug(`${this.logPrefix} on chain data was not fetched`)
      return
    }

    this.pools = new AddressMap(
      onChainData.map((poolState) => [poolState.pool, poolState]),
    )
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.updateNablaState()

    this.started = true

    logger.info(
      `${this.logPrefix} is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) `,
    )
  }

  private async queryOnChainData(): Promise<NablaPoolState[] | undefined> {
    try {
      const routers = await this.client.readContract({
        address: this.factory.portal,
        abi: NablaPortalAbiItems,
        functionName: 'getRouters',
      })

      const [routerAssets, routerOracles] = await Promise.all([
        this.client.multicall({
          allowFailure: false,
          contracts: routers.map((router) => {
            return {
              address: this.factory.portal,
              abi: NablaPortalAbiItems,
              functionName: 'getRouterAssets',
              args: [router],
            } as const
          }),
        }),
        this.client.multicall({
          allowFailure: false,
          contracts: routers.map((router) => {
            return {
              address: router,
              abi: NablaRouterAbiItems,
              functionName: 'oracleAdapter',
            } as const
          }),
        }),
      ])

      const assetsWithRouter = routers.flatMap((router, index) =>
        routerAssets[index].map((asset) => ({
          router,
          asset,
          oracle: routerOracles[index],
        })),
      )

      const tokenAssetsWithRouter = (
        await Promise.all(
          assetsWithRouter.map(async ({ asset, router, oracle }) => {
            const assetToken = await this.tokenManager.findToken(asset)
            return {
              asset: assetToken,
              router,
              oracle,
            }
          }),
        )
      )
        .filter(isKnownToken)
        .map((tar) => ({ ...tar, asset: tar.asset.toRToken }))

      const oracleAssetStrings = await this.client.multicall({
        allowFailure: false,
        contracts: tokenAssetsWithRouter.map(({ oracle, asset }) => {
          return {
            address: oracle,
            abi: NablaOracleAbiItems,
            functionName: 'addressToAsset',
            args: [asset.address],
          } as const
        }),
      })

      const priceFeedIds = await this.client.multicall({
        allowFailure: false,
        contracts: oracleAssetStrings.map((oracleAsset, index) => {
          return {
            address: tokenAssetsWithRouter[index].oracle,
            abi: NablaOracleAbiItems,
            functionName: 'assetToPriceFeedId',
            args: [oracleAsset],
          } as const
        }),
      })

      for (let i = 0; i < priceFeedIds.length; ++i) {
        this.priceFeedIdMap.set(
          priceFeedIds[i],
          tokenAssetsWithRouter[i].asset.address as Address,
        )
      }

      const pools = await this.client.multicall({
        allowFailure: false,
        contracts: tokenAssetsWithRouter.map(({ router, asset }) => {
          return {
            address: router,
            abi: NablaRouterAbiItems,
            functionName: 'poolByAsset',
            args: [asset.address],
          } as const
        }),
      })

      const poolsWithassetsWithRouter = tokenAssetsWithRouter.map(
        (assetsWithRouter, index) => ({
          ...assetsWithRouter,
          pool: pools[index],
        }),
      )

      const [
        poolReserves,
        poolReservesWithSlippage,
        totalLiabilities,
        swapFees,
        slippageCurves,
        maxCoverageRatiosForSwapIn,
      ] = await Promise.all([
        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'reserve',
            } as const
          }),
        }),

        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            invariant(pool)
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'reserveWithSlippage',
            } as const
          }),
        }),
        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            invariant(pool)
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'totalLiabilities',
            } as const
          }),
        }),
        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            invariant(pool)
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'swapFees',
            } as const
          }),
        }),
        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'slippageCurve',
            } as const
          }),
        }),
        this.client.multicall({
          allowFailure: false,
          contracts: poolsWithassetsWithRouter.map(({ pool }) => {
            return {
              address: pool,
              abi: NablaSwapPoolAbiItems,
              functionName: 'maxCoverageRatioForSwapIn',
            } as const
          }),
        }),
      ])

      const poolsWithMetadata = poolsWithassetsWithRouter.map((par, index) => {
        const [lpFee, backstopFee, protocolFee] = swapFees[index]
        return {
          ...par,
          reserve: poolReserves[index],
          reserveWithSlippage: poolReservesWithSlippage[index],
          totalLiabilities: totalLiabilities[index],
          fee: Number(backstopFee + protocolFee),
          lpFee: Number(lpFee),
          curve: slippageCurves[index],
          maxCoverageRatioForSwapIn: maxCoverageRatiosForSwapIn[index],
        }
      })

      const curveParams = await this.client.multicall({
        allowFailure: false,
        contracts: poolsWithMetadata.map(({ curve }) => {
          return {
            address: curve,
            abi: NablaCurveAbiItems,
            functionName: 'params',
          } as const
        }),
      })

      return poolsWithMetadata.map((p, index) => {
        return {
          ...p,
          curveBeta: curveParams[index][0],
          curveC: curveParams[index][1],
          oraclePrice: 0n,
          priceData: [],
        } as const
      })
    } catch (err) {
      logger.error(
        `${this.logPrefix} Error encountered during on chain data querying`,
        err,
      )
    }

    return []
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: NablaPoolCode[]
    fetching: Promise<NablaPoolCode>[]
  } {
    const prefetched = this.getCurrentPoolCodes().filter((poolCode) => {
      const tokens0hasToken0 = containsToken(tokens0, poolCode.pool.token0)
      const tokens1HasToken1 = containsToken(tokens1, poolCode.pool.token1)
      if (tokens0hasToken0 && tokens1HasToken1) return true

      const tokens0hasToken1 = containsToken(tokens0, poolCode.pool.token1)
      const tokens1HasToken0 = containsToken(tokens1, poolCode.pool.token0)
      return tokens0hasToken1 && tokens1HasToken0
    })

    return {
      prefetched,
      // Not going to fetch on-demand
      fetching: [],
    }
  }

  getCurrentPoolCodes(): NablaPoolCode[] {
    if (
      !this.pools ||
      Date.now() - this.priceWatcher.lastUpdateTime > this.acceptableStaleness
    ) {
      return []
    }

    const routersToPools = new AddressMap<NablaPoolState[]>()

    for (const poolState of this.pools.values()) {
      if (!routersToPools.has(poolState.router)) {
        routersToPools.set(poolState.router, [])
      }
      routersToPools.get(poolState.router)!.push(poolState)
    }

    return routersToPools
      .keys()
      .flatMap((router) =>
        this.getPoolCodesForRouter(router, routersToPools.get(router)!),
      )
      .toArray()
  }

  getPoolCodesForRouter(
    router: Address,
    pools: NablaPoolState[],
  ): NablaPoolCode[] {
    const poolCore = new NablaPoolCore(this.factory.portal, router, pools)

    if (poolCore.poolStates.some((ps) => !ps.priceData.length)) {
      return []
    }

    return poolCore
      .createRPool()
      .map(
        (nablaRPool) =>
          new NablaPoolCode(nablaRPool, this.factory.liquidityProvider),
      )
  }

  isStarted(): boolean {
    return this.started
  }

  /**
   * Update the reserve for a specific pool
   */
  private updatePoolReserve(
    poolAddress: Address,
    reserve: bigint,
    reserveWithSlippage: bigint,
    totalLiabilities: bigint,
  ): EventType {
    if (this.pools.has(poolAddress)) {
      return 'eventIgnore'
    }

    this.pools.set(poolAddress, {
      ...this.pools.get(poolAddress)!,
      reserve,
      reserveWithSlippage,
      totalLiabilities,
    })

    return 'eventKnown'
  }

  /**
   * Update the fees for a specific pool
   */
  private updatePoolFees(
    poolAddress: Address,
    fee: bigint,
    lpFee: bigint,
  ): EventType {
    if (this.pools.has(poolAddress)) {
      return 'eventIgnore'
    }

    this.pools.set(poolAddress, {
      ...this.pools.get(poolAddress)!,
      fee: Number(fee),
      lpFee: Number(lpFee),
    })
    return 'eventKnown'
  }

  private handlePriceUpdate = (
    priceFeedUpdate: z.infer<typeof PriceFeedUpdateSchema>,
  ) => {
    for (const price of priceFeedUpdate.parsed) {
      const assetPrice: AssetPrice = {
        price: price.price.price,
        publish_time: price.price.publish_time,
      }
      const asset = this.priceFeedIdMap.get(`0x${price.id}`)
      if (!asset) {
        continue
      }

      for (const [poolsAddr, poolState] of this.pools.entries()) {
        if (isAddressEqual(poolState.asset.address as Address, asset)) {
          this.pools.set(poolsAddr, {
            ...poolState,
            oraclePrice: assetPrice.price,
            priceData: priceFeedUpdate.binary.data,
          })
        }
      }
    }
  }
}
