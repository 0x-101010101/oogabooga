import { type Address, type Hex, zeroAddress } from 'viem'
import type { ChainId } from '../chain/index.js'
import { type MultiRoute, type RouteLeg, RouteStatus } from '../tines/index.js'
import { HEXer } from './HEXer.js'
import type { PoolCode } from './pool-codes/PoolCode.js'
import {
  Competitor,
  type CompetitorOutcomes,
  type MultiRouteOB,
} from './router.js'
import { getTokenType, TokenType } from './tines-to-route-processor-2.js'
import { TinesToRouteProcessor4 } from './tines-to-route-processor-4.js'

class TinesToRouteProcessorOB extends TinesToRouteProcessor4 {
  override getPoolCode(l: RouteLeg): PoolCode {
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
    if (route.status === RouteStatus.NoWay || route.legs.length === 0)
      return '0x'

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
  // Use executor as base between swaps
  const rpc = new TinesToRouteProcessorOB(
    executor,
    route.fromToken.chainId as ChainId,
    pools,
  )
  // Always send back to the executor to be processed internally
  return rpc.getOBRouteProcessorCode(
    route,
    executor,
    feeCode,
    feeSplitCode,
    slippageSplitFeeCode,
    competitorQuotes,
  )
}
