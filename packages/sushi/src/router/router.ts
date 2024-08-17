import { logger } from '@oogabooga/utils'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  encodeFunctionData,
  prepareEncodeFunctionData,
  zeroAddress,
} from 'viem'
import { OBRouterAbi } from '../abi/obRouterAbi.js'
import { routeProcessor2Abi } from '../abi/routeProcessor2Abi.js'
import { routeProcessor4Abi } from '../abi/routeProcessor4Abi.js'
import type { ChainId } from '../chain/index.js'
import { Native, WNATIVE } from '../currency/index.js'
import { Token, type Type } from '../currency/index.js'
import {
  type MultiRoute,
  type NetworkInfo,
  type RPool,
  type RToken,
  findMultiRouteExactIn,
  getBigInt,
} from '../tines/index.js'
import { LiquidityProviders } from './liquidity-providers/index.js'
import type { PoolCode } from './pool-codes/index.js'
import {
  type PermitData,
  RouterLiquiditySource,
  getRouteProcessor2Code,
} from './tines-to-route-processor-2.js'
import { getRouteProcessor4Code } from './tines-to-route-processor-4.js'
import { getRouteProcessorOBCode } from './tines-to-route-processor-ob.js'

function TokenToRToken(t: Type): RToken {
  if (t instanceof Token) return t.toRToken
  const nativeRToken: RToken = {
    address: '',
    name: t.name,
    symbol: t.symbol,
    chainId: t.chainId,
    decimals: 18,
  }
  return nativeRToken
}

const RP2processRouteEncodeData = prepareEncodeFunctionData({
  abi: routeProcessor2Abi,
  functionName: 'processRoute',
})
const RP4processRouteEncodeData = prepareEncodeFunctionData({
  abi: routeProcessor4Abi,
  functionName: 'processRoute',
})
const RPOBprocessRouteEncodeData = prepareEncodeFunctionData({
  abi: OBRouterAbi,
  functionName: 'swap',
})

const isWrap = ({ fromToken, toToken }: { fromToken: Type; toToken: Type }) =>
  fromToken.isNative &&
  toToken.wrapped.address === Native.onChain(toToken.chainId).wrapped.address
const isUnwrap = ({ fromToken, toToken }: { fromToken: Type; toToken: Type }) =>
  toToken.isNative &&
  fromToken.wrapped.address ===
    Native.onChain(fromToken.chainId).wrapped.address

export interface RPParams {
  tokenIn: Address
  amountIn: bigint
  tokenOut: Address
  amountOutMin: bigint
  to: Address
  routeCode: Hex
  data: string
  value?: bigint | undefined
}

type SwapTokenInfo = {
  inputToken: Address
  inputAmount: bigint
  outputToken: Address
  outputQuote: bigint
  outputMin: bigint
  outputReceiver: Address
}

export type RPOBParams = {
  swapTokenInfo: SwapTokenInfo
  pathDefinition: Hex
  executor: Address
  referralCode: number
  data: string
  value?: bigint | undefined
}

export type PoolFilter = (list: RPool) => boolean

interface RouteProcessor2ParamsMapperParams {
  poolCodesMap: Map<string, PoolCode>
  route: MultiRoute
  fromToken: Type
  toToken: Type
  to: Address
  RPAddr: Address
  gaslessForwarderAddress: Address
  isGaslessTx?: boolean
  permits?: PermitData[]
  maxPriceImpact?: number | undefined
  source?: RouterLiquiditySource
}

type RouteProcessorOBParamsMapperParams = {
  poolCodesMap: Map<string, PoolCode>
  route: MultiRoute
  fromToken: Type
  toToken: Type
  to: Address
  router: Address
  executor: Address
  maxSlippage?: number | undefined
  referralCode?: number | undefined
}
const FEE_THRESHOLD = 0.0015
const FEE_PERCENTAGE = 0.00069
const FEE_PERCENTAGE_DISPLAY = FEE_PERCENTAGE * 100
const FEES = BigInt(FEE_PERCENTAGE * 1e18)
const FEE_DENOM = 10n ** 18n

export type MultiRouteOB = MultiRoute & {
  amountOutFee: bigint
  feePercentage: number
}

export type CompetitorOutcomes = {
  source: string
  amountOut: bigint
}[]

export class Router {
  static findBestRouteOB(
    poolCodes: Map<string, PoolCode> | PoolCode[],
    chainId: ChainId,
    fromToken: Type,
    amountIn: bigint,
    toToken: Type,
    gasPrice: number,
    providers?: LiquidityProviders[], // all providers if undefined
    poolFilter?: PoolFilter,
  ): {
    route: MultiRouteOB
    bestCompetitorAmountOut: bigint
    competitors: CompetitorOutcomes
  } {
    const bestRoute = this.findBestRoute(
      poolCodes,
      chainId,
      fromToken,
      amountIn,
      toToken,
      gasPrice,
      providers,
      poolFilter,
    )

    if (bestRoute.status === 'NoWay') {
      return {
        route: {
          ...bestRoute,
          amountOutFee: 0n,
          feePercentage: 0,
        },
        bestCompetitorAmountOut: 0n,
        competitors: [],
      }
    }

    const competitors: [string, LiquidityProviders[]][] = [
      [LiquidityProviders.Bex.toString(), [LiquidityProviders.Bex]],
      ['Kodiak', [LiquidityProviders.KodiakV2, LiquidityProviders.KodiakV3]],
    ]

    const competitorRoutes = competitors
      .map(([source, liquidityProviders]) => {
        const route = this.findBestRoute(
          poolCodes,
          chainId,
          fromToken,
          amountIn,
          toToken,
          gasPrice,
          liquidityProviders,
        )

        return {
          source,
          liquidityProviders,
          route: route,
        }
      })
      // Descending, so best competitor first
      .sort((a, b) => Number(b.route.amountOut - a.route.amountOut))

    const bestCompetitorOutcome = competitorRoutes[0]
    invariant(bestCompetitorOutcome, 'There is always at least 1 competitor')

    const beatsEveryCompetitor =
      ((bestRoute.amountOutBI - bestCompetitorOutcome.route.amountOutBI) *
        10n ** 18n) /
        bestRoute.amountOutBI >=
      BigInt(FEE_THRESHOLD * 1e18)

    logger.debug('best flow', bestRoute.flow)
    competitorRoutes.forEach((c) => {
      logger.debug('competitor flow', c.source, c.route.flow)
    })
    if (beatsEveryCompetitor) {
      // Quote needs to take fees into account
      const amountOutFee = (bestRoute.amountOutBI * FEES) / FEE_DENOM
      const amountOutPostFees = bestRoute.amountOutBI - amountOutFee

      const bestRouteWithFees: MultiRouteOB = {
        ...bestRoute,
        amountOutBI: amountOutPostFees,
        amountOut: Number(amountOutPostFees),
        amountOutFee,
        feePercentage: FEE_PERCENTAGE_DISPLAY,
      }
      return {
        route: bestRouteWithFees,
        bestCompetitorAmountOut: bestCompetitorOutcome.route.amountOutBI,
        competitors: competitorRoutes.map((c) => ({
          source: c.source,
          amountOut: c.route.amountOutBI,
        })),
      }
    }

    const expectedOutcome = {
      route: { ...bestRoute, amountOutFee: 0n, feePercentage: 0 },
      bestCompetitorAmountOut: bestCompetitorOutcome.route.amountOutBI,
      competitors: competitorRoutes.map((c) => ({
        source: c.source,
        amountOut: c.route.amountOutBI,
      })),
    }

    // Invariant met: best route is better than all competitors
    if (bestRoute.amountOut >= bestCompetitorOutcome.route.amountOut)
      return expectedOutcome

    // Check if best route is better than all competitors
    // Otherwise might have to give out some competitor
    for (const competitor of competitorRoutes) {
      // If filtered providers is not part of the competitor then skip
      if (
        providers &&
        providers.length > 0 &&
        competitor.liquidityProviders.some((lp) => !providers?.includes(lp))
      )
        continue

      // Expected outcome if best route is better than next best route
      if (bestRoute.amountOut >= bestCompetitorOutcome.route.amountOut)
        return expectedOutcome

      // This should not happen but if it ever does we need to improve it
      // We should use the competitor route to display
      logger.warning('Best route is worse than best competitor', {
        bestRoute,
        competitorRoutes,
      })
      return {
        route: {
          ...competitor.route,
          amountOutFee: 0n,
          feePercentage: 0,
        },
        bestCompetitorAmountOut: bestCompetitorOutcome.route.amountOutBI,
        competitors: competitorRoutes.map((c) => ({
          source: c.source,
          amountOut: c.route.amountOutBI,
        })),
      }
    }

    return expectedOutcome
  }

  static findBestRoute(
    poolCodes: Map<string, PoolCode> | PoolCode[],
    chainId: ChainId,
    fromToken: Type,
    amountIn: bigint,
    toToken: Type,
    gasPrice: number,
    providers?: LiquidityProviders[], // all providers if undefined
    poolFilter?: PoolFilter,
  ): MultiRoute {
    const networks: NetworkInfo[] = [
      {
        chainId: Number(chainId),
        baseToken: WNATIVE[chainId] as RToken,
        gasPrice: gasPrice as number,
      },
    ]

    let poolCodesMap: Map<string, PoolCode>
    if (poolCodes instanceof Map) poolCodesMap = poolCodes
    else {
      poolCodesMap = new Map()
      poolCodes.forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))
    }

    let poolCodesList =
      poolCodes instanceof Map ? Array.from(poolCodes.values()) : poolCodes
    if (providers && providers.length > 0) {
      poolCodesList = poolCodesList.filter((pc) =>
        [...providers, LiquidityProviders.NativeWrap].includes(
          pc.liquidityProvider,
        ),
      )
    }
    let pools = poolCodesList.map(({ pool }) => pool)

    if (poolFilter) pools = pools.filter(poolFilter)

    const route = findMultiRouteExactIn(
      TokenToRToken(fromToken),
      TokenToRToken(toToken),
      amountIn,
      pools,
      networks,
      gasPrice,
    )

    return {
      ...route,
      legs: route.legs.map((l) => ({
        ...l,
        // TODO: refactor these to be included directly into the RPool and Graph
        poolName: poolCodesMap.get(l.uniqueId)?.poolName ?? 'Unknown Pool',
        liquidityProvider:
          poolCodesMap.get(l.uniqueId)?.liquidityProvider ?? 'Unknown Provider',
      })),
    }
  }

  static routeProcessor2Params({
    poolCodesMap,
    route,
    fromToken,
    toToken,
    to,
    RPAddr,
    gaslessForwarderAddress,
    isGaslessTx = false,
    permits = [],
    maxPriceImpact = 0.005,
    source = RouterLiquiditySource.Sender,
  }: RouteProcessor2ParamsMapperParams): RPParams {
    const tokenIn =
      fromToken instanceof Token
        ? (fromToken.address as Address)
        : '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
    const tokenOut =
      toToken instanceof Token
        ? (toToken.address as Address)
        : '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
    const isWrapOrUnwap =
      isWrap({ fromToken, toToken }) || isUnwrap({ fromToken, toToken })
    const amountOutMin = isWrapOrUnwap
      ? route.amountOutBI
      : (route.amountOutBI * getBigInt((1 - maxPriceImpact) * 1_000_000)) /
        1_000_000n

    const routeCode = getRouteProcessor2Code(
      route,
      RPAddr,
      isGaslessTx ? gaslessForwarderAddress : to,
      poolCodesMap,
      isGaslessTx,
      permits,
      source,
    ) as Hex
    const data = encodeFunctionData({
      ...RP2processRouteEncodeData,
      args: [tokenIn, route.amountInBI, tokenOut, amountOutMin, to, routeCode],
    })
    return {
      tokenIn,
      amountIn: route.amountInBI,
      tokenOut,
      amountOutMin,
      to,
      routeCode,
      data,
      value: fromToken instanceof Token ? undefined : route.amountInBI,
    }
  }

  static routeProcessor3Params = this.routeProcessor2Params
  static routeProcessor3_1Params = this.routeProcessor2Params
  static routeProcessor3_2Params = this.routeProcessor2Params

  static routeProcessor4Params({
    poolCodesMap,
    route,
    fromToken,
    toToken,
    to,
    RPAddr,
    gaslessForwarderAddress,
    isGaslessTx = false,
    permits = [],
    maxPriceImpact = 0.005,
    source = RouterLiquiditySource.Sender,
  }: RouteProcessor2ParamsMapperParams): RPParams {
    const tokenIn =
      fromToken instanceof Token
        ? (fromToken.address as Address)
        : '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
    const tokenOut =
      toToken instanceof Token
        ? (toToken.address as Address)
        : '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
    const isWrapOrUnwap =
      isWrap({ fromToken, toToken }) || isUnwrap({ fromToken, toToken })
    const amountOutMin = isWrapOrUnwap
      ? route.amountOutBI
      : (route.amountOutBI * getBigInt((1 - maxPriceImpact) * 1_000_000)) /
        1_000_000n

    try {
      const routeCode = getRouteProcessor4Code(
        route,
        RPAddr,
        isGaslessTx ? gaslessForwarderAddress : to,
        poolCodesMap,
        isGaslessTx,
        permits,
        source,
      ) as Hex
      const data = encodeFunctionData({
        ...RP4processRouteEncodeData,
        args: [
          tokenIn,
          route.amountInBI,
          tokenOut,
          amountOutMin,
          to,
          routeCode,
        ],
      })
      return {
        tokenIn,
        amountIn: route.amountInBI,
        tokenOut,
        amountOutMin,
        to,
        routeCode,
        data,
        value: fromToken instanceof Token ? undefined : route.amountInBI,
      }
    } catch (error) {
      logger.error('Error while encoding routeProcessor4 data', error, {
        poolCodesMap,
        route,
        fromToken,
        toToken,
        to,
        RPAddr,
        gaslessForwarderAddress,
        isGaslessTx,
        permits,
        maxPriceImpact,
        source,
      })
      throw error
    }
  }

  static routeProcessorOBParams({
    poolCodesMap,
    route,
    fromToken,
    toToken,
    to,
    router,
    executor,
    maxSlippage = 0.005,
    referralCode = 1,
  }: RouteProcessorOBParamsMapperParams): RPOBParams {
    const inputToken =
      fromToken instanceof Token ? (fromToken.address as Address) : zeroAddress
    const inputAmount = route.amountInBI
    const outputToken =
      toToken instanceof Token ? (toToken.address as Address) : zeroAddress
    const isWrapOrUnwap =
      isWrap({ fromToken, toToken }) || isUnwrap({ fromToken, toToken })
    const outputQuote = route.amountOutBI
    const outputMin = isWrapOrUnwap
      ? outputQuote
      : (outputQuote * getBigInt((1 - maxSlippage) * 1_000_000)) / 1_000_000n
    const outputReceiver = to

    const swapTokenInfo: SwapTokenInfo = {
      inputAmount,
      inputToken,
      outputToken,
      outputMin,
      outputQuote,
      outputReceiver,
    }

    const pathDefinition = getRouteProcessorOBCode(
      route,
      router,
      executor,
      poolCodesMap,
    ) as Hex
    const data = encodeFunctionData({
      ...RPOBprocessRouteEncodeData,
      args: [swapTokenInfo, pathDefinition, executor, referralCode],
    })

    return {
      swapTokenInfo,
      pathDefinition,
      executor,
      referralCode,
      data,
      value: fromToken instanceof Token ? undefined : route.amountInBI,
    }
  }

  // Human-readable route printing
  static routeToHumanString(
    poolCodesMap: Map<string, PoolCode>,
    route: MultiRoute,
    fromToken: Type,
    toToken: Type,
    shiftPrimary = '',
    shiftSub = '    ',
  ): string {
    let res = ''
    res += `${shiftPrimary}Route Status: ${route.status}\n`
    res += `${shiftPrimary}Input: ${
      route.amountIn / 10 ** fromToken.decimals
    } ${fromToken.symbol}\n`
    route.legs.forEach((l, i) => {
      res += `${shiftSub}${i + 1}. ${l.tokenFrom.symbol} ${Math.round(
        l.absolutePortion * 100,
      )}% -> [${poolCodesMap.get(l.uniqueId)?.poolName}] -> ${
        l.tokenTo.symbol
      }\n`
      //logger.info(l.poolAddress, l.assumedAmountIn, l.assumedAmountOut)
    })
    const output =
      Number.parseInt(route.amountOutBI.toString()) / 10 ** toToken.decimals
    res += `${shiftPrimary}Output: ${output} ${route.toToken.symbol}`

    return res
  }
}

export function tokenQuantityString(token: Type, amount: bigint) {
  const denominator = 10n ** BigInt(token.decimals)
  const integer = amount / denominator
  const fractional = amount - integer * denominator
  if (fractional === 0n) return `${integer} ${token.symbol}`
  const paddedFractional = fractional.toString().padStart(token.decimals, '0')
  return `${integer}.${paddedFractional} ${token.symbol}`
}
