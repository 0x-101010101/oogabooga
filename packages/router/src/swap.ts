import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import type Redis from 'ioredis'
import {
  type ChainId,
  type CompetitorOutcomes,
  type LiquidityProviders,
  type MultiRouteOB,
  NativeWrapProvider,
  type RouteFail,
  type RouteSuccess,
  type RouteSuccessWithExecution,
  Router,
  type Type,
  competitorOutcomesSchema,
  makeAPIOBObject,
  makeAPIOBObjectFull,
  multiRouteOBSchema,
} from 'sushi'
import { RouteStatus } from 'sushi/tines'
import type { Address } from 'viem'
import type { PoolFetcherConfig } from './ExtractorClient'
import type { RouterProvider } from './RouterProvider'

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
  liquidityProviders: LiquidityProviders[]
}

const CACHE_EXPIRY = 10

export class SwapService {
  chainId: ChainId

  constructor(
    readonly routerProvider: RouterProvider,
    readonly cache: Redis,
    readonly enableCache: boolean,
  ) {
    this.chainId = routerProvider.extractorClient.chainId
  }

  private getSwapKey(params: SwapCacheKeyParams) {
    return `swap:${params.chainId}:${params.tokenIn}:${params.tokenOut}:${params.amountIn}:${params.block}:${params.liquidityProviders}`
  }

  private async getSwapCache(params: SwapCacheKeyParams) {
    if (!this.enableCache) {
      return
    }
    const res = await this.cache.get(this.getSwapKey(params))
    if (!res) {
      return
    }
    const { success, data, error } = swapCacheBodySchema.safeParse(
      JSON.parse(res),
    )
    if (!success) {
      logger.error('Swap cache parsing error', error)
      return
    }
    logger.debug('Cache hit', params, data)
    return data
  }

  private async setSwapCache(
    params: {
      block: number
      chainId: number
      tokenIn: Address
      tokenOut: Address
      amountIn: bigint
      liquidityProviders: LiquidityProviders[]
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
    to,
    liquidityProviders,
    config,
  }: {
    tokenIn: Type
    tokenOut: Type
    amountIn: bigint
    routerAddress: Address
    executorAddress: Address
    maxSlippage: number
    referralCode: number
    to?: Address | undefined
    liquidityProviders?: LiquidityProviders[] | undefined
    config?: PoolFetcherConfig
  }): Promise<RouteFail | RouteSuccessWithExecution | RouteSuccess> {
    const { extractorClient, gasPriceProvider } = this.routerProvider

    const poolCodesMap = await extractorClient.getKnownPoolsForTokens(
      tokenIn,
      tokenOut,
      config,
    ) // needs to be changed

    const nativeProvider = new NativeWrapProvider(
      this.chainId,
      // @ts-ignore
      undefined, // actually it is not used
    )

    // Add wrappers
    nativeProvider
      .getCurrentPoolList()
      .forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))

    const swapCacheKeyParams = {
      chainId: this.chainId,
      block: extractorClient.lastProcessedBlock ?? 0,
      tokenIn: tokenIn.address,
      tokenOut: tokenOut.address,
      amountIn,
      liquidityProviders: liquidityProviders ?? [],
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
      const gasPrice = gasPriceProvider.currGasPrice
      const res = Router.findBestRouteOB(
        poolCodesMap,
        this.chainId,
        tokenIn,
        amountIn,
        tokenOut,
        gasPrice,
        liquidityProviders,
        config?.obFlow,
      )
      route = res.route
      bestCompetitorAmountOut = res.bestCompetitorAmountOut
      competitors = res.competitors

      if (route.status === RouteStatus.Success) {
        this.setSwapCache(swapCacheKeyParams, {
          route,
          bestCompetitorAmountOut,
          competitors,
        })
      }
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
        }),
        routerAddress,
      )
    }

    return makeAPIOBObject(route, bestCompetitorAmountOut, competitors)
  }
}
