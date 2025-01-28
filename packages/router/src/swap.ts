import {
  type LiquidityProviders,
  NativeWrapProvider,
  type RouteFail,
  type RouteSuccess,
  type RouteSuccessWithExecution,
  Router,
  type Type,
  makeAPIOBObject,
  makeAPIOBObjectFull,
} from 'sushi'
import type { ExtractorSupportedChainId } from 'sushi/config'
import type { Address } from 'viem'
import type { PoolFetcherConfig } from './ExtractorClient'
import type { RouterProvider } from './RouterProvider'

export abstract class SwapService {
  static async swap({
    chainId,
    routerProvider,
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
    chainId: ExtractorSupportedChainId
    routerProvider: RouterProvider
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
    const { extractorClient, gasPriceProvider } = routerProvider

    const poolCodesMap = await extractorClient.getKnownPoolsForTokens(
      tokenIn,
      tokenOut,
      config,
    ) // needs to be changed

    const nativeProvider = new NativeWrapProvider(
      chainId,
      // @ts-ignore
      undefined, // actually it is not used
    )

    // Add wrappers
    nativeProvider
      .getCurrentPoolList()
      .forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))

    const gasPrice = gasPriceProvider.currGasPrice
    const { route, bestCompetitorAmountOut, competitors } =
      Router.findBestRouteOB(
        poolCodesMap,
        chainId,
        tokenIn,
        amountIn,
        tokenOut,
        gasPrice,
        liquidityProviders,
      )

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
