import { type Address, zeroAddress } from 'viem'
import {
  type MultiRoute,
  type RToken,
  type RouteLeg,
  RouteStatus,
} from '../tines/index.js'
import type { MultiRouteOB, RPOBParams, RPParams } from './router.js'

function makeAPI02Token(token: RToken) {
  return {
    address: (token.address as Address) || zeroAddress,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
  }
}

function makeAPI02Leg(leg: RouteLeg, tokens: TokenConvertor) {
  return {
    poolAddress: leg.poolAddress,
    poolType: leg.poolType,
    // @ts-ignore
    poolName: leg.poolName as string, // Don't know how, but it exists. Too long to recreate it from poolCodes
    // @ts-ignore
    liquidityProvider: leg.liquidityProvider as string,
    poolFee: leg.poolFee,
    tokenFrom: tokens.getTokenIndex(leg.tokenFrom)!,
    tokenTo: tokens.getTokenIndex(leg.tokenTo)!,
    share: leg.absolutePortion,
    assumedAmountIn: BigInt(leg.assumedAmountIn).toString(),
    assumedAmountOut: BigInt(leg.assumedAmountOut).toString(),
  }
}

type Tokens = ReturnType<typeof makeAPI02Token>[]
type Route = ReturnType<typeof makeAPI02Leg>[]

class TokenConvertor {
  tokens: Tokens = []
  tokenMap = new Map<string, number>()

  _tokenId(t: RToken) {
    return t.tokenId ?? t.symbol
  }

  addToken(t: RToken) {
    if (this.tokenMap.get(this._tokenId(t)) === undefined) {
      this.tokens.push(makeAPI02Token(t))
      this.tokenMap.set(this._tokenId(t), this.tokens.length - 1)
    }
  }

  getTokenIndex(t: RToken) {
    return this.tokenMap.get(this._tokenId(t))
  }

  getTokenList() {
    return this.tokens
  }
}

export function makeAPI02Object(
  route: MultiRoute,
  rpParams: RPParams | undefined,
  routeProcessorAddr: string,
  gaslessForwarderAddr: string,
  permittedValue?: bigint,
) {
  if (route.status === RouteStatus.NoWay) return { status: RouteStatus.NoWay }
  const tokens = new TokenConvertor()
  route.legs.forEach((l) => {
    tokens.addToken(l.tokenFrom)
    tokens.addToken(l.tokenTo)
  })

  return {
    status: route.status,
    tokens: tokens.getTokenList(),
    tokenFrom: tokens.getTokenIndex(route.fromToken),
    tokenTo: tokens.getTokenIndex(route.toToken),

    primaryPrice: route.primaryPrice,
    swapPrice: route.swapPrice,
    priceImpact: route.priceImpact,

    amountIn: route.amountInBI.toString(),
    assumedAmountOut: route.amountOutBI.toString(),
    gasSpent: route.gasSpent,

    route: route.legs.map((l) => makeAPI02Leg(l, tokens)),

    ...(rpParams
      ? {
          routeProcessorAddr,
          routeProcessorArgs: {
            tokenIn: rpParams.tokenIn,
            amountIn: rpParams.amountIn.toString(),
            tokenOut: rpParams.tokenOut,
            amountOutMin: rpParams.amountOutMin.toString(),
            to: rpParams.to,
            routeCode: rpParams.routeCode,
            txdata: rpParams.data,
            value: rpParams.value?.toString(),
          },
          gaslessTxForwarderAddr: gaslessForwarderAddr,
          permittedValue: permittedValue?.toString(),
        }
      : {}),
  }
}

export function makeAPIOBObject(
  route: MultiRouteOB,
  competitorAmountOut: number,
): RouteFail | RouteSuccess {
  if (route.status === RouteStatus.NoWay) return { status: RouteStatus.NoWay }

  const tokens = new TokenConvertor()
  route.legs.forEach((l) => {
    tokens.addToken(l.tokenFrom)
    tokens.addToken(l.tokenTo)
  })

  return {
    status: route.status,
    hasExecutionArgs: false,
    routeMetadata: {
      tokens: tokens.getTokenList(),
      tokenFrom: tokens.getTokenIndex(route.fromToken)!,
      tokenTo: tokens.getTokenIndex(route.toToken)!,

      primaryPrice: route.primaryPrice!,
      swapPrice: route.swapPrice!,
      priceImpact: route.priceImpact!,

      amountIn: route.amountInBI.toString(),
      assumedAmountOut: route.amountOutBI.toString(),
      amountOutFee: route.amountOutFee.toString(),
      gasSpent: route.gasSpent,

      route: route.legs.map((l) => makeAPI02Leg(l, tokens)),
      competitorAmountOut,
    },
  }
}

export function makeAPIOBObjectFull(
  route: MultiRouteOB,
  competitorAmountOut: number,
  rpParams: RPOBParams,
  routerAddress: Address,
): RouteFail | RouteSuccessWithExecution {
  if (route.status === RouteStatus.NoWay) return { status: RouteStatus.NoWay }

  const tokens = new TokenConvertor()
  route.legs.forEach((l) => {
    tokens.addToken(l.tokenFrom)
    tokens.addToken(l.tokenTo)
  })
  const base = makeAPIOBObject(route, competitorAmountOut)
  if (base.status === RouteStatus.NoWay) return base

  return {
    routeMetadata: base.routeMetadata,
    status: base.status,
    hasExecutionArgs: true,
    routerAddr: routerAddress,
    routerArgs: {
      swapTokenInfo: {
        inputToken: rpParams.swapTokenInfo.inputToken,
        inputAmount: rpParams.swapTokenInfo.inputAmount.toString(),
        outputToken: rpParams.swapTokenInfo.outputToken,
        outputQuote: rpParams.swapTokenInfo.outputQuote.toString(),
        outputMin: rpParams.swapTokenInfo.outputMin.toString(),
        outputReceiver: rpParams.swapTokenInfo.outputReceiver,
      },
      pathDefinition: rpParams.pathDefinition,
      executor: rpParams.executor,
      referralCode: rpParams.referralCode,
      txdata: rpParams.data,
      value: rpParams.value?.toString(),
    },
  } satisfies RouteSuccessWithExecution
}

export type RouteMetadata = {
  tokens: Tokens
  tokenFrom: number
  tokenTo: number
  primaryPrice: number
  swapPrice: number
  priceImpact: number
  amountIn: string
  assumedAmountOut: string
  amountOutFee: string
  gasSpent: number
  competitorAmountOut: number
  route: Route
}

export type RouteSuccess = {
  status: RouteStatus.Success | RouteStatus.Partial
  hasExecutionArgs: false
  routeMetadata: RouteMetadata
}

export type RouteSuccessWithExecution = {
  status: RouteStatus.Success | RouteStatus.Partial
  hasExecutionArgs: true
  routeMetadata: RouteMetadata
  routerAddr: Address
  routerArgs: {
    swapTokenInfo: {
      inputToken: Address
      inputAmount: string
      outputToken: Address
      outputQuote: string
      outputMin: string
      outputReceiver: Address
    }
    pathDefinition: string
    executor: Address
    referralCode: number
    txdata: string
    value?: string | undefined
  }
}

export type RouteFail = {
  status: RouteStatus.NoWay
}

export function makeAPIObject(route: MultiRoute, rpParams: RPParams) {
  if (route.status === RouteStatus.NoWay) return { status: RouteStatus.NoWay }

  const tokens = new TokenConvertor()
  route.legs.forEach((l) => {
    tokens.addToken(l.tokenFrom)
    tokens.addToken(l.tokenTo)
  })

  return {
    status: route.status as RouteStatus.Success | RouteStatus.Partial,
    tokens: tokens.getTokenList(),
    tokenFrom: tokens.getTokenIndex(route.fromToken)!,
    tokenTo: tokens.getTokenIndex(route.toToken)!,

    price: route.primaryPrice!,
    priceImpact: route.priceImpact!,

    amountIn: route.amountInBI.toString(),
    assumedAmountOut: route.amountOutBI.toString(),
    amountOutMin: rpParams.amountOutMin.toString(),

    route: route.legs.map((l) => makeAPI02Leg(l, tokens)),
  }
}
