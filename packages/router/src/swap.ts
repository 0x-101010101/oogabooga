import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { z } from '@oogabooga/core/zod'
import type { ChainId } from '@oogabooga/graph/chain'
import type { RouterConfig } from '@oogabooga/graph/config'
import type { Type } from '@oogabooga/graph/currency'
import {
  type ChainLiquidityProviders,
  type CompetitorOutcomes,
  competitorOutcomesSchema,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  type MultiRouteOB,
  makeAPIOBObject,
  makeAPIOBObjectFull,
  multiRouteOBSchema,
  NativeWrapProvider,
  type RouteFail,
  type RouteMetadata,
  Router,
  type RouteSuccess,
  type RouteSuccessWithExecution,
  serializePoolsBinary,
} from '@oogabooga/graph/router'
import type Redis from 'ioredis'
import type { Address } from 'viem'
import type { Pool } from 'workerpool'
import type { ExtractorClient, PoolFetcherConfig } from './ExtractorClient'
import { getReferralFee } from './ReferralFee'

const swapCacheBodySchema = z.object({
  route: multiRouteOBSchema,
  bestCompetitorAmountOut: z.coerce.bigint(),
  competitors: competitorOutcomesSchema,
})
type SwapCacheBody = z.infer<typeof swapCacheBodySchema>

type SwapCacheKeyParams = {
  block: number
  chainId: number
  tokenIn: Address
  tokenOut: Address
  amountIn: bigint
  liquidityProviders: ChainLiquidityProviders[]
  poolBlacklist: Address[]
}

export type RouteResult = {
  route: MultiRouteOB
  bestCompetitorAmountOut: bigint
  competitors: CompetitorOutcomes
}

const CACHE_EXPIRY = 10

export class SwapService {
  chainId: ChainId

  constructor(
    readonly extractorClient: ExtractorClient,
    readonly workerPool: Pool,
    readonly cache: Redis,
    readonly enableCache: boolean,
    readonly isProd: boolean,
    readonly isWorkerEnabled: boolean,
  ) {
    this.chainId = extractorClient.chainId
  }

  private getSwapKey(params: SwapCacheKeyParams) {
    return `swap:${params.chainId}:${params.tokenIn}:${params.tokenOut}:${params.amountIn}:${params.block}:${params.liquidityProviders}:${params.poolBlacklist}`
  }

  private async getSwapCache(params: SwapCacheKeyParams) {
    if (!this.enableCache) {
      return
    }
    // Make sure they are unique before proceding
    params.liquidityProviders = _.unique(params.liquidityProviders).toSorted()
    params.poolBlacklist = _.unique(params.poolBlacklist).toSorted()

    if (
      params.liquidityProviders.length ===
      Object.values(LIQUIDITY_PROVIDERS_BY_CHAIN[this.chainId]).length
    ) {
      // Assign empty to save space
      params.liquidityProviders = []
    }

    const res = await this.cache.get(this.getSwapKey(params))
    if (!res) {
      return
    }

    try {
      const { success, data, error } = swapCacheBodySchema.safeParse(
        JSON.parse(res),
      )
      if (!success) {
        logger.error('Swap cache parsing error', error)
        return
      }
      logger.debug('Cache hit', params, data)
      return data
    } catch (error) {
      logger.error('Swap cache causing unexpected error', error, { res })
      return
    }
  }

  private async setSwapCache(
    params: {
      block: number
      chainId: number
      tokenIn: Address
      tokenOut: Address
      amountIn: bigint
      liquidityProviders: ChainLiquidityProviders[]
      poolBlacklist: Address[]
    },
    result: SwapCacheBody,
  ) {
    if (!this.enableCache) {
      return
    }
    await this.cache.setex(
      this.getSwapKey(params),
      CACHE_EXPIRY,
      JSON.stringify(result),
    )
    logger.debug('Cache written', params, result)
  }

  async swap({
    tokenIn,
    tokenOut,
    amountIn,
    routerAddress,
    executorAddress,
    maxSlippage,
    referralCode,
    routerConfig,
    to,
    liquidityProviders,
    config,
    gasPrice,
    additionalPoolBlacklist,
  }: {
    tokenIn: Type
    tokenOut: Type
    amountIn: bigint
    routerAddress: Address
    executorAddress: Address
    maxSlippage: number
    referralCode: number
    gasPrice: number
    routerConfig: RouterConfig
    to?: Address | undefined
    liquidityProviders?: ChainLiquidityProviders[] | undefined
    config?: PoolFetcherConfig
    additionalPoolBlacklist?: Address[]
  }): Promise<RouteFail | RouteSuccessWithExecution | RouteSuccess> {
    const { pools: poolCodesMap, poolsArray } =
      this.extractorClient.getKnownPoolsForTokens(tokenIn, tokenOut, config)
    const poolBlacklist = routerConfig.blacklistPools.concat(
      additionalPoolBlacklist ?? [],
    )

    const nativeProvider = new NativeWrapProvider(this.chainId)

    // Add wrappers
    for (const p of nativeProvider.getCurrentPoolList()) {
      poolCodesMap.set(p.pool.uniqueID(), p)
    }

    const swapCacheKeyParams = {
      chainId: this.chainId,
      block: this.extractorClient.lastProcessedBlock ?? 0,
      tokenIn: tokenIn.address,
      tokenOut: tokenOut.address,
      amountIn,
      liquidityProviders: liquidityProviders ?? [],
      poolBlacklist: poolBlacklist ?? [],
    }

    const swapCache = await this.getSwapCache(swapCacheKeyParams)

    let route: MultiRouteOB
    let bestCompetitorAmountOut: bigint
    let competitors: CompetitorOutcomes

    if (swapCache) {
      bestCompetitorAmountOut = swapCache.bestCompetitorAmountOut
      competitors = swapCache.competitors
      route = swapCache.route
    } else {
      let res: RouteResult
      if (this.isWorkerEnabled) {
        const deserializedPools = serializePoolsBinary(poolsArray, 0, 0) // dont need BN or gas

        try {
          const result = await this.workerPool.exec(
            'swap',
            [
              {
                deserializedPools,
                chainId: this.chainId,
                tokenIn,
                amountIn,
                tokenOut,
                gasPrice,
                routerConfig,
                liquidityProviders,
                obFlow: config?.obFlow,
                poolBlacklist,
              },
            ],
            {
              transfer: [deserializedPools.buffer],
            },
          )

          if (!result) {
            return { status: 'NoWay' }
          }
          res = {
            ...result,
            route: {
              ...result.route,
              legs: JSON.parse(result.route.legs),
            },
          }
        } catch (err) {
          logger.error('Swap failed on router', err)
          return { status: 'NoWay' }
        }
      } else {
        res = Router.findBestRouteOB(
          poolCodesMap,
          this.chainId,
          tokenIn,
          amountIn,
          tokenOut,
          gasPrice,
          routerConfig,
          liquidityProviders,
          config?.obFlow,
          poolBlacklist,
        )
      }
      route = res.route
      bestCompetitorAmountOut = res.bestCompetitorAmountOut
      competitors = res.competitors

      if (route.status === 'Partial') {
        return { status: 'NoWay' }
      }

      if (route.status === 'Success') {
        this.setSwapCache(swapCacheKeyParams, {
          route,
          bestCompetitorAmountOut,
          competitors,
        })
      }
    }

    const referralFee = getReferralFee(referralCode)
    // Explicitly applying referral fee after cache
    if (referralFee) {
      Router.applyAmountOutFee(route, referralFee)
    }

    if (to) {
      return makeAPIOBObjectFull(
        route,
        bestCompetitorAmountOut,
        competitors,
        Router.routeProcessorOBParams({
          poolCodesMap,
          route,
          fromToken: tokenIn,
          toToken: tokenOut,
          to,
          executor: executorAddress,
          maxSlippage,
          referralCode,
          competitors,
          routerConfig,
        }),
        routerAddress,
      )
    }

    return makeAPIOBObject(route, bestCompetitorAmountOut, competitors)
  }

  static makeInternalRouteMetadata(routeMetadata: RouteMetadata) {
    // Leaving out competitorAmountOut
    const {
      competitorAmountOut: _competitorAmountOut,
      primaryPrice: _primaryPrice,
      route,
      ...metadata
    } = routeMetadata

    return {
      ...metadata,
      // Leave out specific parameters
      route: route.map(({ poolType, poolName, ...r }) => r),
    }
  }
}
