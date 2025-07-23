import { BigIntMath } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'
import invariant from 'tiny-invariant'
import {
  type Address,
  encodeFunctionData,
  type Hex,
  isAddressEqual,
  prepareEncodeFunctionData,
  zeroAddress,
} from 'viem'
import { OBRouterAbi } from '../abi/obRouterAbi.js'
import { routeProcessor2Abi } from '../abi/routeProcessor2Abi.js'
import { routeProcessor4Abi } from '../abi/routeProcessor4Abi.js'
import { ChainId } from '../chain/index.js'
import { Native, Token, type Type, WNATIVE } from '../currency/index.js'
import {
  findMultiRouteExactIn,
  getBigInt,
  type MultiRoute,
  type NetworkInfo,
  NoWayMultiRoute,
  PoolType,
  RouteStatus,
  type RPool,
  type RToken,
  rTokenSchema,
} from '../tines/index.js'
import { FEE_SPLIT_CODE } from './fee-share.js'
import {
  type ChainLiquidityProviders,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
} from './liquidity-providers/LiquidityProvider.js'
import type { PoolCode } from './pool-codes/index.js'
import {
  getRouteProcessor2Code,
  type PermitData,
  RouterLiquiditySource,
} from './tines-to-route-processor-2.js'
import { getRouteProcessor4Code } from './tines-to-route-processor-4.js'
import { getRouteProcessorOBCode } from './tines-to-route-processor-ob.js'

function TokenToRToken(t: Type): RToken {
  if (t instanceof Token) return t.toRToken
  const nativeRToken: RToken = {
    address: zeroAddress,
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

export const routeLegOBSchema = z.object({
  poolType: z.nativeEnum(PoolType),
  poolAddress: zAddress,
  uniqueId: z.string(),
  poolFee: z.number(),

  tokenFrom: rTokenSchema,
  tokenTo: rTokenSchema,

  assumedAmountIn: z.number(),
  assumedAmountOut: z.number(),

  swapPortion: z.number(),
  absolutePortion: z.number(),
  liquidityProvider: z.string(),
  poolName: z.string(),
})

export type RouteLegOB = z.infer<typeof routeLegOBSchema>

type RouteProcessorOBParamsMapperParams = {
  poolCodesMap: Map<string, PoolCode>
  route: MultiRouteOB
  fromToken: Type
  toToken: Type
  to: Address
  executor: Address
  maxSlippage?: number | undefined
  referralCode?: number | undefined
  competitors: CompetitorOutcomes
}
const FEE_THRESHOLD = BigInt(0.0015 * 1e18)
const FEE_PERCENTAGE = 0.00069
const FEE_DENOM = 10n ** 18n
const FEE_DENOM_NUM = 1e18
const FEE_CODE = 1

export const multiRouteOBSchema = z.object({
  status: z.nativeEnum(RouteStatus),
  fromToken: rTokenSchema,
  toToken: rTokenSchema,
  primaryPrice: z.number().optional(),
  swapPrice: z.number().optional(),
  priceImpact: z.number().optional(),
  amountIn: z.number(),
  amountInBI: z.coerce.bigint(),
  amountOut: z.number(),
  amountOutBI: z.coerce.bigint(),
  gasSpent: z.number(),
  totalAmountOut: z.number(),
  totalAmountOutBI: z.coerce.bigint(),
  flow: z.number(),
  amountOutFee: z.coerce.bigint(),
  legs: z.array(routeLegOBSchema),
})
export type MultiRouteOB = z.infer<typeof multiRouteOBSchema>

export enum Competitor {
  OogaBooga = 'OogaBooga',
  Bex = 'Bex',
  Kodiak = 'Kodiak',
}

export const competitorOutcomesSchema = z.array(
  z.object({
    source: z.nativeEnum(Competitor),
    amountOut: z.coerce.bigint(),
  }),
)
export type CompetitorOutcomes = z.infer<typeof competitorOutcomesSchema>

type CompetitorRoute = {
  source: Competitor
  liquidityProviders: ChainLiquidityProviders<ChainId>[]
  route: MultiRoute
}

function getMultiRouteOB(
  poolCodesMap: Map<string, PoolCode>,
  route: MultiRoute,
): MultiRouteOB {
  return {
    ...route,
    legs: route.legs.map(
      (l): RouteLegOB => ({
        ...l,
        // TODO: refactor these to be included directly into the RPool and Graph
        poolName: poolCodesMap.get(l.uniqueId)?.poolName ?? 'Unknown Pool',
        liquidityProvider:
          poolCodesMap.get(l.uniqueId)?.liquidityProvider ?? 'Unknown Provider',
      }),
    ),
    amountOutFee: 0n,
  }
}

export class Router {
  // Apply fee in-place
  static applyAmountOutFee(route: MultiRouteOB, feePercentage: number) {
    const feeAmount =
      (route.amountOutBI * BigInt(feePercentage * FEE_DENOM_NUM)) / FEE_DENOM

    route.amountOutBI = route.amountOutBI - feeAmount
    route.amountOutFee += feeAmount
    route.amountOut = Number(route.amountOutBI)
  }

  static findBestRouteOB(
    poolCodes: Map<string, PoolCode>,
    chainId: ChainId,
    fromToken: Type,
    amountIn: bigint,
    toToken: Type,
    gasPrice: number,
    providers?: ChainLiquidityProviders<ChainId>[], // all providers if undefined
    obFlow?: number,
    poolBlacklist?: Address[],
    isProd?: boolean,
    enableCompetitorFee?: boolean,
  ): {
    route: MultiRouteOB
    bestCompetitorAmountOut: bigint
    competitors: CompetitorOutcomes
  } {
    const obRoute = this.findBestRoute(
      poolCodes,
      chainId,
      fromToken,
      amountIn,
      toToken,
      gasPrice,
      providers,
      (p) =>
        !isAddressEqual(
          p.address,
          '0x02e5f501d658dded33af7a6f6c330a4be21f5a82',
        ) &&
        !isAddressEqual(
          p.address,
          '0x71651368C85916710C4CB6E464a456c4e00273e8',
        ) &&
        !isAddressEqual(
          p.address,
          '0x4a055aaee9066cd39923d401e27ff942a35f3dec',
        ) &&
        !poolBlacklist?.includes(p.address),
      obFlow,
    )

    if (obRoute.status === 'NoWay') {
      return {
        route: getMultiRouteOB(poolCodes, obRoute),
        bestCompetitorAmountOut: 0n,
        competitors: [],
      }
    }

    if (!enableCompetitorFee) {
      return {
        route: getMultiRouteOB(poolCodes, obRoute),
        bestCompetitorAmountOut: 0n,
        competitors: [],
      }
    }

    let competitors: [
      Competitor,
      ChainLiquidityProviders<typeof ChainId.BERACHAIN>[],
    ][]

    if (chainId === ChainId.BERACHAIN) {
      competitors = [
        [
          Competitor.Bex,
          [
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].Bex,
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BerachainSwapComposableStable,
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BerachainSwapWeighted,
          ],
        ],
        [
          Competitor.Kodiak,
          [
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].KodiakV2,
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].KodiakV3,
            LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].KodiakPanda,
          ],
        ],
      ]
    } else {
      competitors = []
    }

    // Exception for wrapping and unwrapping
    if (isWrap({ fromToken, toToken }) || isUnwrap({ fromToken, toToken })) {
      return {
        route: getMultiRouteOB(poolCodes, obRoute),
        bestCompetitorAmountOut: obRoute.amountOutBI,
        competitors: competitors.map(([source]) => ({
          source,
          amountOut: obRoute.amountOutBI,
        })),
      }
    }

    const competitorRoutes = competitors.map(([source, liquidityProviders]) => {
      const lps = liquidityProviders.filter((provider) =>
        providers?.length ? providers.includes(provider) : true,
      )

      if (lps.length === 0) {
        return {
          source,
          liquidityProviders: [],
          route: NoWayMultiRoute(fromToken.toRToken, toToken.toRToken),
        }
      }

      const route = this.findBestRoute(
        poolCodes,
        chainId,
        fromToken,
        amountIn,
        toToken,
        gasPrice,
        lps,
        (p) => !poolBlacklist?.includes(p.address),
        10,
        isProd,
      )

      return {
        source,
        liquidityProviders,
        route: route,
      }
    })

    // Descending, so best competitor first
    const allRoutesOrdered: CompetitorRoute[] = [
      {
        source: Competitor.OogaBooga,
        route: obRoute,
        liquidityProviders: [],
      },
      ...competitorRoutes,
    ].sort((a, b) => Number(b.route.amountOut - a.route.amountOut))

    const bestRoute = allRoutesOrdered[0]
    const runnerUpRoute = allRoutesOrdered[1]
    invariant(bestRoute, 'Best route must exist')
    invariant(runnerUpRoute, 'Runner up route must exist')

    // Should not usually happen, but if it does then give it to the competitor
    if (bestRoute.source !== Competitor.OogaBooga) {
      // Only use the routes that satisfy providers filter
      const approvedRoutes = providers
        ? allRoutesOrdered.filter((r) =>
            r.liquidityProviders.every((lp) => providers.includes(lp)),
          )
        : allRoutesOrdered
      const bestApprovedRoute = approvedRoutes[0]
      invariant(bestApprovedRoute, 'Best approved route must exist')

      return {
        route: getMultiRouteOB(poolCodes, bestApprovedRoute.route),
        bestCompetitorAmountOut: bestRoute.route.amountOutBI,
        competitors: competitorRoutes.map((c) => ({
          source: c.source,
          amountOut: c.route.amountOutBI,
        })),
      }
    }

    // Beats competitor, so apply fee
    if (this.beatsCompetitorByMargin(bestRoute, runnerUpRoute, FEE_THRESHOLD)) {
      const route = getMultiRouteOB(poolCodes, bestRoute.route)

      // Quote needs to take fees into account
      this.applyAmountOutFee(route, FEE_PERCENTAGE)

      return {
        route,
        bestCompetitorAmountOut: runnerUpRoute.route.amountOutBI,
        competitors: competitorRoutes.map((c) => ({
          source: c.source,
          amountOut: c.route.amountOutBI,
        })),
      }
    }

    // Can't beat competitor so no fees
    return {
      route: getMultiRouteOB(poolCodes, bestRoute.route),
      bestCompetitorAmountOut: runnerUpRoute.route.amountOutBI,
      competitors: competitorRoutes.map((c) => ({
        source: c.source,
        amountOut: c.route.amountOutBI,
      })),
    }
  }

  private static beatsCompetitorByMargin(
    first: CompetitorRoute,
    second: CompetitorRoute,
    threshold: bigint,
  ) {
    invariant(
      first.route.amountOutBI >= second.route.amountOutBI,
      'First route is worse than second',
    )
    // Doesnt beat competitor if the route is only through stablecoin pool
    if (
      first.route.legs.length === 1 &&
      first.route.legs[0]?.poolType === PoolType.Stablecoin
    ) {
      return false
    }
    if (second.route.amountOutBI === 0n) return true
    return (
      ((first.route.amountOutBI - second.route.amountOutBI) * FEE_DENOM) /
        second.route.amountOutBI >=
      threshold
    )
  }

  static findBestRoute(
    poolCodes: Map<string, PoolCode> | PoolCode[],
    chainId: ChainId,
    fromToken: Type,
    amountIn: bigint,
    toToken: Type,
    gasPrice: number,
    providers?: ChainLiquidityProviders<ChainId>[], // all providers if undefined
    poolFilter?: PoolFilter,
    flow?: number,
    isProd?: boolean,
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
      const liquidityProviders = [
        ...providers,
        LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].NativeWrap,
      ]
      poolCodesList = poolCodesList.filter((pc) =>
        liquidityProviders.includes(pc.liquidityProvider),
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
      flow,
      isProd,
    )

    return route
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
    executor,
    maxSlippage = 0.005,
    referralCode = 1,
    competitors,
  }: RouteProcessorOBParamsMapperParams): RPOBParams {
    const inputToken =
      fromToken instanceof Token ? (fromToken.address as Address) : zeroAddress
    const inputAmount = route.amountInBI
    const outputToken =
      toToken instanceof Token ? (toToken.address as Address) : zeroAddress
    const isWrapOrUnwap =
      isWrap({ fromToken, toToken }) || isUnwrap({ fromToken, toToken })
    const outputQuote = isWrapOrUnwap ? route.amountInBI : route.amountOutBI
    const outputMin = isWrapOrUnwap
      ? outputQuote
      : // Prevent from having 0 output, 1 must be minimum
        BigIntMath.max(
          (outputQuote * getBigInt((1 - maxSlippage) * 1_000_000)) / 1_000_000n,
          1n,
        )
    const outputReceiver = to

    const swapTokenInfo: SwapTokenInfo = {
      inputAmount,
      inputToken,
      outputToken,
      outputMin,
      outputQuote,
      outputReceiver,
    }

    // Constant fee applied
    const feeCode = route.amountOutFee > 0 ? FEE_CODE : 0
    const feeSplitCode = FEE_SPLIT_CODE[referralCode] ?? 0
    const slippageSplitFeeCode = FEE_SPLIT_CODE[referralCode] ?? 0

    const pathDefinition = getRouteProcessorOBCode(
      route,
      executor,
      poolCodesMap,
      feeCode,
      feeSplitCode,
      slippageSplitFeeCode,
      competitors,
    )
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
