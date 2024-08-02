import type { Address, Hex } from 'viem'
import type { ChainId } from '../chain/index.js'
import { type MultiRoute, type RouteLeg, RouteStatus } from '../tines/index.js'
import type { PoolCode } from './pool-codes/PoolCode.js'
import { TokenType, getTokenType } from './tines-to-route-processor-2.js'
import { TinesToRouteProcessor4 } from './tines-to-route-processor-4.js'

class TinesToRouteProcessorOB extends TinesToRouteProcessor4 {
  override getPoolCode(l: RouteLeg): PoolCode {
    const pc = this.pools.get(l.uniqueId)
    if (pc === undefined) {
      throw new Error(`unknown pool: ${l.uniqueId}`)
    }
    return pc
  }

  getOBRouteProcessorCode(route: MultiRoute, to: Address): Hex | '' {
    // 0. Check for no route
    if (route.status === RouteStatus.NoWay || route.legs.length === 0) return ''

    this.calcTokenOutputLegs(route)
    let res: Hex = '0x'

    const processedTokens = new Set<string | undefined>()
    route.legs.forEach((l) => {
      const token = l.tokenFrom
      if (processedTokens.has(token.tokenId)) return
      processedTokens.add(token.tokenId)

      if (this.isOnePoolOptimization(token, route))
        res += this.processOnePoolCode(token, route, to)
      else {
        switch (getTokenType(token)) {
          case TokenType.NATIVE:
            res += this.processNativeCode(token, route, to)
            break
          case TokenType.ERC20:
            // Always process internal assets
            res += this.processERC20Code(true, token, route, to)
            break
          case TokenType.BENTO:
            res += this.processBentoCode(token, route, to)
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
  route: MultiRoute,
  router: Address,
  executor: Address,
  pools: Map<string, PoolCode>,
): string {
  // Use executor as base between swaps
  const rpc = new TinesToRouteProcessorOB(
    executor,
    route.fromToken.chainId as ChainId,
    pools,
  )
  // The to address is always the router itself
  return rpc.getOBRouteProcessorCode(route, router)
}
