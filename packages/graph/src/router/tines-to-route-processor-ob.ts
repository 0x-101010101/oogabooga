import invariant from 'tiny-invariant'
import { type Address, type Hex, zeroAddress } from 'viem'
import type { ChainId } from '../chain/index.js'
import type { MultiRoute, RouteLeg, RToken } from '../tines/index.js'
import { HEXer } from './HEXer.js'
import { PoolCode } from './pool-codes/PoolCode.js'
import {
  Competitor,
  type CompetitorOutcomes,
  type MultiRouteOB,
} from './router.js'

export enum TokenType {
  NATIVE = 'NATIVE',
  ERC20 = 'ERC20',
  BENTO = 'BENTO',
}

export interface PermitData {
  value: bigint
  deadline: bigint
  v: number
  r: string
  s: string
}

export function getTokenType(token: RToken): TokenType {
  if (token.address === zeroAddress) return TokenType.NATIVE
  return typeof token.chainId === 'string' && token.chainId.startsWith('Bento')
    ? TokenType.BENTO
    : TokenType.ERC20
}

class TinesToRouteProcessorOB {
  routeProcessorAddress: string
  chainId: ChainId
  pools: Map<string, PoolCode>
  tokenOutputLegs: Map<string, RouteLeg[]> = new Map()

  constructor(
    routeProcessorAddress: string,
    chainId: ChainId,
    pools: Map<string, PoolCode>,
  ) {
    this.routeProcessorAddress = routeProcessorAddress
    this.chainId = chainId
    this.pools = pools
  }

  getPoolCode(l: RouteLeg): PoolCode {
    const pc = this.pools.get(l.uniqueId)
    if (pc === undefined) {
      throw new Error(`unknown pool: ${l.uniqueId}`)
    }
    return pc
  }

  private processBaseArgs(
    route: MultiRoute,
    feeCode: number,
    feeSplitCode: number,
    slippageSplitFeeCode: number,
    competitorQuotes: CompetitorOutcomes,
  ): Hex {
    const toToken = route.toToken.address || zeroAddress
    const bexQuote = competitorQuotes.find(
      (c) => c.source === Competitor.Bex,
    )?.amountOut
    const kodiakQuote = competitorQuotes.find(
      (c) => c.source === Competitor.Kodiak,
    )?.amountOut

    const hex = new HEXer()
      .address(toToken)
      .uint8(feeCode)
      .uint8(feeSplitCode)
      .uint8(slippageSplitFeeCode)
      .uint(route.amountOutBI)
      .uint(bexQuote ?? 0n)
      .uint(kodiakQuote ?? 0n)

    return hex.toHexString()
  }

  getOBRouteProcessorCode(
    route: MultiRouteOB,
    executor: Address,
    feeCode: number,
    feeSplitCode: number,
    slippageSplitFeeCode: number,
    competitorQuotes: CompetitorOutcomes,
  ): Hex {
    // 0. Check for no route
    if (route.status === 'NoWay' || route.legs.length === 0) return '0x'

    this.calcTokenOutputLegs(route)
    let res: Hex = this.processBaseArgs(
      route,
      feeCode,
      feeSplitCode,
      slippageSplitFeeCode,
      competitorQuotes,
    )

    const processedTokens = new Set<string | undefined>()
    route.legs.forEach((l) => {
      const token = l.tokenFrom
      if (processedTokens.has(token.tokenId)) return
      processedTokens.add(token.tokenId)

      if (this.isOnePoolOptimization(token, route))
        res += this.processOnePoolCode(token, route, executor)
      else {
        switch (getTokenType(token)) {
          case TokenType.NATIVE:
            res += this.processNativeCode(token, route, executor)
            break
          case TokenType.ERC20:
            // Always process internal assets
            res += this.processERC20Code(true, token, route, executor)
            break
          case TokenType.BENTO:
            res += this.processBentoCode(token, route, executor)
            break
          default:
            throw new Error(`Unknown token type of token ${token.symbol}`)
        }
      }
    })

    return res
  }

  processNativeCode(
    token: RToken,
    route: MultiRoute,
    toAddress: string,
  ): string {
    const outputLegs = this.tokenOutputLegs.get(token.tokenId as string)
    if (!outputLegs || outputLegs.length < 1) {
      throw new Error(
        `Not 1 output pool for native token: ${outputLegs?.length}`,
      )
    }

    const hex = new HEXer()
      .uint8(3) // processNative commandCode
      .uint8(outputLegs.length)

    outputLegs.forEach((l) => {
      hex.share16(l.swapPortion).hexData(this.swapCode(l, route, toAddress))
    })
    return hex.toString()
  }

  processERC20Code(
    fromMe: boolean,
    token: RToken,
    route: MultiRoute,
    toAddress: string,
  ): string {
    const outputLegs = this.tokenOutputLegs.get(token.tokenId as string)
    if (!outputLegs || outputLegs.length === 0) {
      throw new Error(`No output legs for token ${token.symbol}`)
    }

    const hex = new HEXer()
      .uint8(fromMe ? 1 : 2) // processMyERC20 : processUserERC20 commandCode
      .address(token.address)
      .uint8(outputLegs.length)

    outputLegs.forEach((l) => {
      hex.share16(l.swapPortion).hexData(this.swapCode(l, route, toAddress))
    })
    return hex.toString()
  }

  processOnePoolCode(
    token: RToken,
    route: MultiRoute,
    toAddress: string,
  ): string {
    const outputLegs = this.tokenOutputLegs.get(token.tokenId as string)
    if (!outputLegs || outputLegs.length !== 1) {
      throw new Error(`1 output leg expected ${outputLegs?.length}`)
    }

    const hex = new HEXer()
      .uint8(4) // processOnePool commandCode
      .address(token.address)
      .hexData(this.swapCode(outputLegs[0]!, route, toAddress))
    return hex.toString()
  }

  processBentoCode(
    token: RToken,
    route: MultiRoute,
    toAddress: string,
  ): string {
    const outputLegs = this.tokenOutputLegs.get(token.tokenId as string)
    if (!outputLegs || outputLegs.length === 0) {
      throw new Error(`No output legs for token ${outputLegs?.length}`)
    }

    const hex = new HEXer()
      .uint8(5) // processInsideBento commandCode
      .address(token.address)
      .uint8(outputLegs.length)

    outputLegs.forEach((l) => {
      hex.share16(l.swapPortion).hexData(this.swapCode(l, route, toAddress))
    })
    return hex.toString()
  }

  swapCode(leg: RouteLeg, route: MultiRoute, toAddress: string): string {
    const pc = this.getPoolCode(leg)
    const to = this.getPoolOutputAddress(leg, route, toAddress)
    return pc.getSwapCodeForRouteProcessor4(leg, route, to) //, this.presendedLegs.has(leg))
  }

  getPoolOutputAddress(
    l: RouteLeg,
    route: MultiRoute,
    toAddress: string,
  ): string {
    let outAddress
    const outputDistribution =
      this.tokenOutputLegs.get(l.tokenTo.tokenId as string) || []
    if (outputDistribution.length === 0) {
      outAddress = toAddress
    } else if (outputDistribution.length === 1) {
      outAddress = this.getPoolCode(outputDistribution[0]!).getStartPoint(
        l,
        route,
      )
      if (outAddress === PoolCode.RouteProcessorAddress)
        outAddress = this.routeProcessorAddress
      //else this.presendedLegs.add(outputDistribution[0])
    } else {
      outAddress = this.routeProcessorAddress
    }
    return outAddress
  }

  isOnePoolOptimization(token: RToken, route: MultiRoute) {
    const outputDistribution =
      this.tokenOutputLegs.get(token.tokenId as string) || []
    if (outputDistribution.length !== 1) return false

    const startPoint = this.getPoolCode(outputDistribution[0]!).getStartPoint(
      outputDistribution[0]!,
      route,
    )
    return startPoint === outputDistribution[0]!.poolAddress
  }

  calcTokenOutputLegs(route: MultiRoute) {
    const res = new Map<string, RouteLeg[]>()

    route.legs.forEach((l) => {
      const tokenId = l.tokenFrom.tokenId?.toString()
      if (tokenId === undefined) {
        invariant(0, 'Unset tokenId')
      } else {
        const legsOutput = res.get(tokenId) || []
        legsOutput.push(l)
        res.set(tokenId, legsOutput)
      }
    })

    this.tokenOutputLegs = res
  }
}

export function getRouteProcessorOBCode(
  route: MultiRouteOB,
  executor: Address,
  pools: Map<string, PoolCode>,
  feeCode: number,
  feeSplitCode: number,
  slippageSplitFeeCode: number,
  competitorQuotes: CompetitorOutcomes,
): Hex {
  const rpc = new TinesToRouteProcessorOB(
    executor,
    route.fromToken.chainId as ChainId,
    pools,
  )
  return rpc.getOBRouteProcessorCode(
    route,
    executor,
    feeCode,
    feeSplitCode,
    slippageSplitFeeCode,
    competitorQuotes,
  )
}
