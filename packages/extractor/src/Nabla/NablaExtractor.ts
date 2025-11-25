import {
  AddressMap,
  loopInterval,
  multicallWithBlock,
  type SafePromise,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  ChainId,
  containsToken,
  NablaPoolCode,
  type Token,
} from '@oogabooga/graph'
import { NablaPoolCore, type NablaPoolState } from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  type DecodeEventLogReturnType,
  decodeEventLog,
  type Hex,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { NablaOracleAbi } from './abis'
import {
  NablaCurveAbiItems,
  NablaEvents,
  NablaOracleAbiItems,
  NablaPortalAbiItems,
  NablaPortalMonadAbiItems,
  NablaRouterAbiItems,
  NablaSwapPoolAbiItems,
} from './NablaAbiItems'
import type { AssetPrice, FactoryNabla } from './types'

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
  private readonly memoryProfiler = new MemoryProfiler('NablaExtractor')

  readonly stalePriceThreshold = 30 // seconds

  pools: AddressMap<NablaPoolState & { latestSnapshotBlock: number }> =
    new AddressMap()
  priceFeedIdMap: Map<Hex, Address> = new Map()

  started = false

  constructor(
    client: PublicClient,
    factory: FactoryNabla,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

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

    const pool = this.pools.get(log.address)

    if (pool && Number(log.blockNumber) <= pool.latestSnapshotBlock) {
      return 'eventIgnore'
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
      case 'PriceFeedUpdate': {
        eventType = this.handleOraclePriceUpdate(log, args)
        break
      }
      default: {
        eventType = 'eventUnknown'
        break
      }
    }

    return eventType
  }

  startPollingRates() {
    loopInterval(async () => {
      if (!this.started) return
      await this.pollPrices()
    }, this.factory.pricesPollingInterval)
  }

  private async pollPrices() {
    const assetToOracle = new AddressMap<Address>()
    for (const p of this.pools.values()) {
      const asset = p.asset.address
      if (!assetToOracle.has(asset)) assetToOracle.set(asset, p.oracle)
    }

    const uniqueAssets = Array.from(assetToOracle.keys())
    if (uniqueAssets.length === 0) return

    const [err, result] = await safeReliableTry(() =>
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: uniqueAssets.map(
          (asset) =>
            ({
              address: assetToOracle.get(asset)!,
              abi: NablaOracleAbi,
              functionName: 'getAssetPrice',
              args: [asset],
            }) as const,
        ),
      }),
    )

    if (err) {
      logger.error(`${this.logPrefix} Failed to fetch oracle prices`, err)
      return
    }

    const nowTs = Math.floor(Date.now() / 1000)
    const priceMap = new AddressMap<bigint>()
    uniqueAssets.forEach((asset, idx) => {
      const price = result.results[idx]
      if (price !== undefined) {
        priceMap.set(asset, price)
      }
    })

    for (const [poolAddr, pool] of this.pools.entries()) {
      const price = priceMap.get(pool.asset.address)
      if (
        price !== undefined &&
        price !== pool.oraclePrice &&
        pool.latestSnapshotBlock < result.blockNumber
      ) {
        this.pools.set(poolAddr, {
          ...pool,
          latestSnapshotBlock: Number(result.blockNumber),
          oraclePrice: price,
          oraclePricePublishTime: nowTs,
        })
      }
    }
  }

  private async updateNablaState() {
    const [err, onChainData] = await this.queryOnChainData()

    if (err || !onChainData) {
      logger.error(`${this.logPrefix} Failed to fetch on chain data`, err)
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

    if (
      this.client.chain?.id === ChainId.HYPER_EVM ||
      this.client.chain?.id === ChainId.MONAD
    )
      this.startPollingRates() // hyper evm and monad oracles don't emit events
  }

  private async queryOnChainData(): SafePromise<
    (NablaPoolState & { latestSnapshotBlock: number })[] | undefined
  > {
    if (this.client.chain?.id === ChainId.MONAD) {
      return this.queryOnChainDataMonad()
    }

    try {
      const routers = await this.client.readContract({
        address: this.factory.portal,
        abi: NablaPortalAbiItems,
        functionName: 'getRouters',
      })

      // Get initial router data with block number
      const [err, routerAssetsAndOracles] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          contracts: [
            ...routers.map(
              (router) =>
                ({
                  address: this.factory.portal,
                  abi: NablaPortalAbiItems,
                  functionName: 'getRouterAssets',
                  args: [router],
                }) as const,
            ),
            ...routers.map(
              (router) =>
                ({
                  address: router,
                  abi: NablaRouterAbiItems,
                  functionName: 'oracleAdapter',
                }) as const,
            ),
          ],
        }),
      )
      if (err) {
        return safeError(err)
      }

      const { blockNumber, results: routerData } = routerAssetsAndOracles

      const routerAssets = routerData
        .slice(0, routers.length)
        .map((r) => r as Address[])
      const routerOracles = routerData
        .slice(routers.length)
        .map((r) => r as Address)

      const assetsWithRouter = routers.flatMap((router, index) =>
        routerAssets[index].map((asset: Address) => ({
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

      const [addressToAssetErr, addressToAssetResult] = await safeReliableTry(
        () =>
          multicallWithBlock(this.client, {
            allowFailure: false,
            blockNumber,
            contracts: tokenAssetsWithRouter.map(
              ({ oracle, asset }) =>
                ({
                  address: oracle,
                  abi: NablaOracleAbiItems,
                  functionName: 'addressToAsset',
                  args: [asset.address],
                }) as const,
            ),
          }),
      )

      if (addressToAssetErr) {
        return safeError(addressToAssetErr)
      }

      const [oracleDataErr, oracleDataResults] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            ...addressToAssetResult.results.map(
              (oracleAsset, index) =>
                ({
                  address: tokenAssetsWithRouter[index].oracle,
                  abi: NablaOracleAbiItems,
                  functionName: 'assetToPriceFeedId',
                  args: [oracleAsset],
                }) as const,
            ),
            ...tokenAssetsWithRouter.map(
              ({ router, asset }) =>
                ({
                  address: router,
                  abi: NablaRouterAbiItems,
                  functionName: 'poolByAsset',
                  args: [asset.address],
                }) as const,
            ),
          ],
        }),
      )

      if (oracleDataErr) {
        return safeError(oracleDataErr)
      }

      const { results: oracleData } = oracleDataResults
      const tokenCount = tokenAssetsWithRouter.length

      const priceFeedIds = oracleData.slice(0, tokenCount).map((r) => r as Hex)

      const pools = oracleData.slice(tokenCount).map((r) => r as Address)

      for (let i = 0; i < priceFeedIds.length; ++i) {
        this.priceFeedIdMap.set(
          priceFeedIds[i],
          tokenAssetsWithRouter[i].asset.address as Address,
        )
      }

      const poolsWithassetsWithRouter = tokenAssetsWithRouter.map(
        (assetsWithRouter, index) => ({
          ...assetsWithRouter,
          pool: pools[index],
        }),
      )

      const [poolsInfoErr, poolsInfoResult] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            ...poolsWithassetsWithRouter.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'reserve',
                }) as const,
            ),
            ...poolsWithassetsWithRouter.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'reserveWithSlippage',
              } as const
            }),
            ...poolsWithassetsWithRouter.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'totalLiabilities',
              } as const
            }),
            ...poolsWithassetsWithRouter.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'swapFees',
              } as const
            }),
            ...poolsWithassetsWithRouter.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'slippageCurve',
                }) as const,
            ),
            ...poolsWithassetsWithRouter.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'maxCoverageRatioForSwapIn',
                }) as const,
            ),
          ],
        }),
      )
      if (poolsInfoErr) {
        return safeError(poolsInfoErr)
      }

      const { results: poolStateData } = poolsInfoResult

      const poolCount = poolsWithassetsWithRouter.length
      const poolReserves = poolStateData
        .slice(0, poolCount)
        .map((r) => r as bigint)
      const poolReservesWithSlippage = poolStateData
        .slice(poolCount, poolCount * 2)
        .map((r) => r as bigint)
      const totalLiabilities = poolStateData
        .slice(poolCount * 2, poolCount * 3)
        .map((r) => r as bigint)
      const swapFees = poolStateData
        .slice(poolCount * 3, poolCount * 4)
        .map((r) => r as readonly [bigint, bigint, bigint])
      const slippageCurves = poolStateData
        .slice(poolCount * 4, poolCount * 5)
        .map((r) => r as Address)
      const maxCoverageRatiosForSwapIn = poolStateData
        .slice(poolCount * 5)
        .map((r) => r as bigint)

      const poolsWithMetadata = poolsWithassetsWithRouter.map((par, index) => {
        const [lpFee, backstopFee, protocolFee] = swapFees[index]
        const oracleAssetString = addressToAssetResult.results[index] as string
        return {
          ...par,
          reserve: poolReserves[index],
          reserveWithSlippage: poolReservesWithSlippage[index],
          totalLiabilities: totalLiabilities[index],
          fee: Number(backstopFee + protocolFee),
          lpFee: Number(lpFee),
          curve: slippageCurves[index],
          maxCoverageRatioForSwapIn: maxCoverageRatiosForSwapIn[index],
          oracleAssetString,
        }
      })

      const [poolsCurveErr, poolsCurveResult] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            ...poolsWithMetadata.map(
              ({ curve }) =>
                ({
                  address: curve,
                  abi: NablaCurveAbiItems,
                  functionName: 'params',
                }) as const,
            ),
          ],
        }),
      )
      if (poolsCurveErr) {
        return safeError(poolsCurveErr)
      }

      const { results: finalData } = poolsCurveResult

      const curveParams = finalData
        .slice(0, poolsWithMetadata.length)
        .map((r) => r as readonly [bigint, bigint])

      return safeResult(
        poolsWithMetadata.map((p, index) => {
          return {
            ...p,
            curveBeta: curveParams[index][0],
            curveC: curveParams[index][1],
            latestSnapshotBlock: Number(blockNumber),
            oraclePrice: 0n, // Initial price is 0, will be updated on first oracle event
            oraclePricePublishTime: 0, // Initial publish time is 0, will be updated on first oracle event
          } as const
        }),
      )
    } catch (err) {
      logger.error(
        `${this.logPrefix} Error encountered during on chain data querying`,
        err,
      )
    }

    return safeResult([])
  }

  private async queryOnChainDataMonad(): SafePromise<
    (NablaPoolState & { latestSnapshotBlock: number })[] | undefined
  > {
    try {
      const routers = await this.client.readContract({
        address: this.factory.portal,
        abi: NablaPortalMonadAbiItems,
        functionName: 'getRouters',
      })

      const [err, routerPoolsAndOracles] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          contracts: [
            ...routers.map(
              (router) =>
                ({
                  address: this.factory.portal,
                  abi: NablaPortalMonadAbiItems,
                  functionName: 'getRouterPools',
                  args: [router],
                }) as const,
            ),
            ...routers.map(
              (router) =>
                ({
                  address: router,
                  abi: NablaRouterAbiItems,
                  functionName: 'oracleAdapter',
                }) as const,
            ),
          ],
        }),
      )
      if (err) {
        return safeError(err)
      }

      const { blockNumber, results: data } = routerPoolsAndOracles

      const routerPoolsData = data
        .slice(0, routers.length)
        .map((r) => r as readonly [Address[], Address[]])
      const routerOracles = data.slice(routers.length).map((r) => r as Address)

      const assetsWithRouterAndPool: Array<{
        router: Address
        asset: Address
        pool: Address
        oracle: Address
      }> = []

      for (let i = 0; i < routers.length; i++) {
        const [assets, pools] = routerPoolsData[i] // getRouterPools returns (assets, pools)
        const router = routers[i]
        const oracle = routerOracles[i]

        for (let j = 0; j < assets.length; j++) {
          assetsWithRouterAndPool.push({
            router,
            asset: assets[j],
            pool: pools[j],
            oracle,
          })
        }
      }

      const tokenAssetsWithRouterAndPool = (
        await Promise.all(
          assetsWithRouterAndPool.map(async (item) => {
            const assetToken = await this.tokenManager.findToken(item.asset)
            return {
              ...item,
              asset: assetToken,
            }
          }),
        )
      )
        .filter(isKnownToken)
        .map((tar) => ({ ...tar, asset: tar.asset.toRToken }))

      const [poolsInfoErr, poolsInfoResult] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            ...tokenAssetsWithRouterAndPool.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'reserve',
                }) as const,
            ),
            ...tokenAssetsWithRouterAndPool.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'reserveWithSlippage',
              } as const
            }),
            ...tokenAssetsWithRouterAndPool.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'totalLiabilities',
              } as const
            }),
            ...tokenAssetsWithRouterAndPool.map(({ pool }) => {
              invariant(pool)
              return {
                address: pool,
                abi: NablaSwapPoolAbiItems,
                functionName: 'swapFees',
              } as const
            }),
            ...tokenAssetsWithRouterAndPool.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'slippageCurve',
                }) as const,
            ),
            ...tokenAssetsWithRouterAndPool.map(
              ({ pool }) =>
                ({
                  address: pool,
                  abi: NablaSwapPoolAbiItems,
                  functionName: 'maxCoverageRatioForSwapIn',
                }) as const,
            ),
          ],
        }),
      )
      if (poolsInfoErr) {
        return safeError(poolsInfoErr)
      }

      const { results: poolStateData } = poolsInfoResult

      const poolCount = tokenAssetsWithRouterAndPool.length
      const poolReserves = poolStateData
        .slice(0, poolCount)
        .map((r) => r as bigint)
      const poolReservesWithSlippage = poolStateData
        .slice(poolCount, poolCount * 2)
        .map((r) => r as bigint)
      const totalLiabilities = poolStateData
        .slice(poolCount * 2, poolCount * 3)
        .map((r) => r as bigint)
      const swapFees = poolStateData
        .slice(poolCount * 3, poolCount * 4)
        .map((r) => r as readonly [bigint, bigint, bigint])
      const slippageCurves = poolStateData
        .slice(poolCount * 4, poolCount * 5)
        .map((r) => r as Address)
      const maxCoverageRatiosForSwapIn = poolStateData
        .slice(poolCount * 5)
        .map((r) => r as bigint)

      const poolsWithMetadata = tokenAssetsWithRouterAndPool.map(
        (par, index) => {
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
        },
      )

      const [poolsCurveErr, poolsCurveResult] = await safeReliableTry(() =>
        multicallWithBlock(this.client, {
          allowFailure: false,
          blockNumber,
          contracts: [
            ...poolsWithMetadata.map(
              ({ curve }) =>
                ({
                  address: curve,
                  abi: NablaCurveAbiItems,
                  functionName: 'params',
                }) as const,
            ),
          ],
        }),
      )
      if (poolsCurveErr) {
        return safeError(poolsCurveErr)
      }

      const { results: finalData } = poolsCurveResult

      const curveParams = finalData
        .slice(0, poolsWithMetadata.length)
        .map((r) => r as readonly [bigint, bigint])

      return safeResult(
        poolsWithMetadata.map((p, index) => {
          return {
            ...p,
            curveBeta: curveParams[index][0],
            curveC: curveParams[index][1],
            latestSnapshotBlock: Number(blockNumber),
            oraclePrice: 0n,
            oraclePricePublishTime: 0,
          } as const
        }),
      )
    } catch (err) {
      logger.error(
        `${this.logPrefix} Error encountered during Monad on chain data querying`,
        err,
      )
    }

    return safeResult([])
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
    const routersToPools = new AddressMap<NablaPoolState[]>()
    const currentTime = Math.floor(Date.now() / 1000)

    for (const poolState of this.pools.values()) {
      const priceAge = currentTime - poolState.oraclePricePublishTime

      if (
        poolState.oraclePricePublishTime !== 0 &&
        priceAge > this.stalePriceThreshold
      ) {
        continue
      }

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
    const poolCore = new NablaPoolCore(
      this.factory.portal,
      router,
      pools,
      this.factory.swapGasCost,
    )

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
    if (!this.pools.has(poolAddress)) {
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
    if (!this.pools.has(poolAddress)) {
      return 'eventIgnore'
    }

    this.pools.set(poolAddress, {
      ...this.pools.get(poolAddress)!,
      fee: Number(fee),
      lpFee: Number(lpFee),
    })
    return 'eventKnown'
  }

  private handleOraclePriceUpdate(
    log: Log,
    args: Extract<
      DecodeEventLogReturnType<typeof NablaEvents>,
      { eventName: 'PriceFeedUpdate' }
    >['args'],
  ): EventType {
    const assetPrice: AssetPrice = {
      price: args.price,
      publish_time: Number(args.publishTime),
    }
    const asset = this.priceFeedIdMap.get(args.id)
    if (!asset) {
      return 'eventIgnore'
    }

    for (const [poolsAddr, poolState] of this.pools.entries()) {
      if (
        Number(log.blockNumber) > poolState.latestSnapshotBlock &&
        isAddressEqual(poolState.asset.address as Address, asset) &&
        isAddressEqual(log.address, poolState.oracle)
      ) {
        this.pools.set(poolsAddr, {
          ...poolState,
          oraclePrice: assetPrice.price,
          oraclePricePublishTime: assetPrice.publish_time,
        })
      }
    }

    return 'eventKnown'
  }

  getMemoryUsage() {
    const poolCount = this.pools.size
    const priceFeedCount = this.priceFeedIdMap.size
    const routerCount = new Set(
      this.pools
        .values()
        .toArray()
        .map((p) => p.router),
    ).size

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      priceFeedCount,
      routerCount,
    })
  }

  getDetailedMemoryAnalysis() {
    const pools = this.pools.values().toArray()

    const routers = new Set(pools.map((p) => p.router))
    const uniqueAssets = new Set(pools.map((p) => p.asset.address))

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.pools.size,
      this.started ? { active: pools.length } : { loading: pools.length },
      {
        priceFeedCount: this.priceFeedIdMap.size,
        routerCount: routers.size,
        uniqueAssets: uniqueAssets.size,
        totalOraclePrices: pools.filter((p) => p.oraclePrice > 0n).length,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
