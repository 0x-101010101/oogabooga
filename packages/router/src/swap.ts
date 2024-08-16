import {
  type LiquidityProviders,
  NativeWrapProvider,
  type RouteFail,
  type RouteSuccess,
  type RouteSuccessWithExecution,
  Router,
  type Type,
  getStaticPoolCodes,
  makeAPIOBObject,
  makeAPIOBObjectFull,
} from 'sushi'
import type { ExtractorSupportedChainId } from 'sushi/config'
import type { Address } from 'viem'
import type { RouterProvider } from './RouterProvider'

export function swap({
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
}): RouteFail | RouteSuccessWithExecution | RouteSuccess {
  const { extractorClient, gasPriceProvider } = routerProvider

  const poolCodesMap = extractorClient.getKnownPoolsForTokens(tokenIn, tokenOut)

  const nativeProvider = new NativeWrapProvider(
    chainId,
    // @ts-ignore
    undefined, // actually it is not used
  )

  // Add wrappers
  nativeProvider
    .getCurrentPoolList()
    .forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))

  // Add pools that are static, doesn't rely on the extractor
  getStaticPoolCodes(chainId).forEach((p) =>
    poolCodesMap.set(p.pool.uniqueID(), p),
  )

  // Process filtering of pools
  if (liquidityProviders && liquidityProviders.length > 0) {
    for (const [poolCodeId, poolCode] of poolCodesMap) {
      if (
        !liquidityProviders.includes(poolCode.liquidityProvider) &&
        poolCode.liquidityProvider !== 'NativeWrap'
      ) {
        poolCodesMap.delete(poolCodeId)
      }
    }
  }

  const gasPrice = gasPriceProvider.currGasPrice
  const { route, bestCompetitorAmountOut, competitors } =
    Router.findBestRouteOB(
      poolCodesMap,
      chainId,
      tokenIn,
      amountIn,
      tokenOut,
      gasPrice,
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
        router: routerAddress,
        executor: executorAddress,
        maxSlippage,
        referralCode,
      }),
      routerAddress,
    )
  }

  return makeAPIOBObject(route, bestCompetitorAmountOut, competitors)
}
