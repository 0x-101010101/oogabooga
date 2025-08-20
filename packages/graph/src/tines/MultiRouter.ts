import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import type { RouterConfig } from '../config/'
import {
  Graph,
  type MultiRoute,
  type NetworkInfo,
  NoWayMultiRoute,
  RouteStatus,
} from './Graph.js'
import { type RPool, type RToken, setTokenId } from './RPool.js'

// Assumes route is a single path
function calcPriceImactWithoutFee(route: MultiRoute) {
  if (route.primaryPrice === undefined || route.swapPrice === undefined) {
    return undefined
  } else {
    let oneMinusCombinedFee = 1
    route.legs.forEach((l) => {
      oneMinusCombinedFee *= 1 - l.poolFee
    })
    //const combinedFee = 1-oneMinusCombinedFee
    return Math.max(
      0,
      1 - route.swapPrice / route.primaryPrice / oneMinusCombinedFee,
    )
  }
}

// Default flow number gets triggered when price impact is negative (aka winning from trade)
// Thus we set the flow to 100 to pick up even more opportunities
const defaultFlowNumber = 30
const maxFlowNumber = 120
// Minimum flow number to use
const minFlowNumber = 30
function calcBestFlowNumber(
  bestSingleRoute: MultiRoute,
  amountIn: bigint | number,
  gasPriceIn?: number,
): number {
  if (typeof amountIn === 'bigint') {
    amountIn = Number.parseInt(amountIn.toString(), 10)
  }

  const priceImpact = calcPriceImactWithoutFee(bestSingleRoute)
  if (!priceImpact) return defaultFlowNumber

  const bestFlowAmount = Math.sqrt(
    (bestSingleRoute.gasSpent * (gasPriceIn || 0) * amountIn) / priceImpact,
  )
  const bestFlowNumber = minFlowNumber + Math.round(amountIn / bestFlowAmount)
  if (!Number.isFinite(bestFlowNumber)) return maxFlowNumber

  const realFlowNumber = Math.max(
    minFlowNumber,
    Math.min(bestFlowNumber, maxFlowNumber),
  )
  return realFlowNumber
}

function getBetterRouteExactIn(
  route1: MultiRoute,
  route2: MultiRoute,
): MultiRoute {
  if (route1.status === RouteStatus.NoWay) return route2
  if (route2.status === RouteStatus.NoWay) return route1
  if (
    route1.status === RouteStatus.Partial &&
    route2.status === RouteStatus.Success
  )
    return route2
  if (
    route2.status === RouteStatus.Partial &&
    route1.status === RouteStatus.Success
  )
    return route1
  return route1.totalAmountOut > route2.totalAmountOut ? route1 : route2
}

function deduplicatePools(pools: RPool[]): RPool[] {
  const poolMap = new Map<string, RPool>()
  pools.forEach((p) => {
    const chId0 = p.token0.chainId || 0
    const chId1 = p.token1.chainId || 0
    const chainInfo =
      chId0 < chId1 ? `_${chId0}_${chId1}` : `_${chId1}_${chId0}`
    poolMap.set(p.uniqueID() + chainInfo, p)
  })
  return Array.from(poolMap.values())
}

export function findMultiRouteExactIn(
  from: RToken,
  to: RToken,
  amountIn: bigint | number,
  pools: RPool[],
  baseTokenOrNetworks: RToken | NetworkInfo[],
  routerConfig: RouterConfig,
  gasPrice?: number,
  flows?: number | number[],
): MultiRoute {
  if (Number(amountIn) <= 0) return NoWayMultiRoute(from, to)

  pools = deduplicatePools(pools)
  checkChainId(pools, baseTokenOrNetworks)
  setTokenId(from, to)
  if (from.tokenId === to.tokenId) return NoWayMultiRoute(from, to)

  let g: Graph
  try {
    g = new Graph(
      pools,
      from,
      baseTokenOrNetworks,
      gasPrice,
      1000,
      routerConfig.newPricing,
    )
  } catch (e) {
    logger.error(
      `error while creating graph for exactIn, attempting to swap ${amountIn} from ${from.symbol} to ${to.symbol}`,
      e,
    )
    return NoWayMultiRoute(from, to)
  }

  let outSingle: MultiRoute | undefined
  let bestFlowNumber: number = defaultFlowNumber

  try {
    if (flows !== undefined) {
      const outWithFlow = g.findBestRouteExactIn(
        from,
        to,
        amountIn,
        flows,
        routerConfig,
      )
      // if this route fails, try routing with single flow. RPools
      // with minimum swap caps will fail here
      if (outWithFlow.status !== RouteStatus.NoWay) return outWithFlow
    }

    outSingle = g.findBestRouteExactIn(from, to, amountIn, 1, routerConfig)

    // Possible optimization of timing
    // if (g.findBestPathExactIn(from, to, amountIn/100 + 10_000, 0)?.gasSpent === 0) return outSingle
    g.cleanTmpData()

    bestFlowNumber = calcBestFlowNumber(
      outSingle,
      amountIn,
      g.getVert(from)?.gasPrice,
    )
    if (bestFlowNumber === 1) return outSingle
  } catch (e) {
    logger.error(
      `error while finding single route exactIn, attempting to swap ${amountIn} from ${from.symbol} to ${to.symbol}`,
      e,
    )
  }

  try {
    const outMulti = g.findBestRouteExactIn(
      from,
      to,
      amountIn,
      bestFlowNumber,
      routerConfig,
    )
    // Use outMulti if outSingle doesn't work
    if (!outSingle) return outMulti

    return getBetterRouteExactIn(outSingle, outMulti)
  } catch (e) {
    logger.error(
      `error while finding multi route exactIn, attempting to swap ${amountIn} from ${from.symbol} to ${to.symbol}`,
      e,
    )
    return outSingle ?? NoWayMultiRoute(from, to)
  }
}

function getBetterRouteExactOut(
  route1: MultiRoute,
  route2: MultiRoute,
  gasPrice: number,
): MultiRoute {
  if (route1.status === RouteStatus.NoWay) return route2
  if (route2.status === RouteStatus.NoWay) return route1
  if (
    route1.status === RouteStatus.Partial &&
    route2.status === RouteStatus.Success
  )
    return route2
  if (
    route2.status === RouteStatus.Partial &&
    route1.status === RouteStatus.Success
  )
    return route1
  const totalAmountIn1 = route1.amountIn + route1.gasSpent * gasPrice
  const totalAmountIn2 = route2.amountIn + route2.gasSpent * gasPrice
  return totalAmountIn1 < totalAmountIn2 ? route1 : route2
}

export function findMultiRouteExactOut(
  from: RToken,
  to: RToken,
  amountOut: bigint | number,
  pools: RPool[],
  baseTokenOrNetworks: RToken | NetworkInfo[],
  routerConfig: RouterConfig,
  gasPrice?: number,
  flows?: number | number[],
  isProd?: boolean,
): MultiRoute {
  pools = deduplicatePools(pools)
  checkChainId(pools, baseTokenOrNetworks)
  setTokenId(from, to)
  if (from.tokenId === to.tokenId) return NoWayMultiRoute(from, to)
  if (typeof amountOut === 'bigint') {
    amountOut = Number.parseInt(amountOut.toString(), 10)
  }

  const g = new Graph(
    pools,
    from,
    baseTokenOrNetworks,
    gasPrice,
    undefined,
    isProd,
  )

  if (flows !== undefined)
    return g.findBestRouteExactOut(from, to, amountOut, flows, routerConfig)

  const inSingle = g.findBestRouteExactOut(from, to, amountOut, 1, routerConfig)
  // Possible optimization of timing
  // if (g.findBestPathExactOut(from, to, amountOut/100 + 10_000, 0)?.gasSpent === 0) return inSingle
  g.cleanTmpData()

  const fromV = g.getVert(from)
  const bestFlowNumber = calcBestFlowNumber(
    inSingle,
    inSingle.amountIn,
    fromV?.gasPrice,
  )
  if (bestFlowNumber === 1) return inSingle

  const inMulti = g.findBestRouteExactOut(
    from,
    to,
    amountOut,
    bestFlowNumber,
    routerConfig,
  )
  return getBetterRouteExactOut(inSingle, inMulti, fromV?.gasPrice || 0)
}

export function findSingleRouteExactIn(
  from: RToken,
  to: RToken,
  amountIn: bigint | number,
  pools: RPool[],
  baseTokenOrNetworks: RToken | NetworkInfo[],
  routerConfig: RouterConfig,
  gasPrice?: number,
  isProd?: boolean,
): MultiRoute {
  pools = deduplicatePools(pools)
  checkChainId(pools, baseTokenOrNetworks)
  setTokenId(from, to)
  if (from.tokenId === to.tokenId) return NoWayMultiRoute(from, to)
  const g = new Graph(
    pools,
    from,
    baseTokenOrNetworks,
    gasPrice,
    undefined,
    isProd,
  )

  const out = g.findBestRouteExactIn(from, to, amountIn, 1, routerConfig)
  return out
}

export function findSingleRouteExactOut(
  from: RToken,
  to: RToken,
  amountOut: bigint | number,
  pools: RPool[],
  baseTokenOrNetworks: RToken | NetworkInfo[],
  routerConfig: RouterConfig,
  gasPrice?: number,
  isProd?: boolean,
): MultiRoute {
  pools = deduplicatePools(pools)
  checkChainId(pools, baseTokenOrNetworks)
  setTokenId(from, to)
  if (from.tokenId === to.tokenId) return NoWayMultiRoute(from, to)
  const g = new Graph(
    pools,
    from,
    baseTokenOrNetworks,
    gasPrice,
    undefined,
    isProd,
  )

  if (typeof amountOut === 'bigint') {
    amountOut = Number.parseInt(amountOut.toString(), 10)
  }

  const out = g.findBestRouteExactOut(from, to, amountOut, 1, routerConfig)
  return out
}

export function calcTokenPrices(
  pools: RPool[],
  baseToken: RToken,
  minPriceLiquidity = 0,
  isProd?: boolean,
): Map<RToken, number> {
  setTokenId(baseToken)
  const g = new Graph(pools, baseToken, baseToken, 0, minPriceLiquidity, isProd)
  const res = new Map<RToken, number>()
  g.vertices.forEach((v) => {
    if (v.price !== 0) res.set(v.token, v.price)
  })
  return res
}

export function getTokenPriceReasoning(
  pools: RPool[],
  baseToken: RToken,
  token: Address,
  minPriceLiquidity = 0,
): string[] {
  setTokenId(baseToken)
  const g = new Graph(pools, baseToken, baseToken, 0, minPriceLiquidity)
  return g.getPriceReasoning(baseToken, 1, token, minPriceLiquidity)
}

export function calcTokenAddressPrices(
  pools: RPool[],
  baseToken: RToken,
  minPriceLiquidity = 0,
  isProd?: boolean,
): Record<string, number> {
  setTokenId(baseToken)
  const g = new Graph(pools, baseToken, baseToken, 0, minPriceLiquidity, isProd)
  const res: Record<string, number> = {}
  g.vertices.forEach((v) => {
    if (v.price !== 0)
      res[v.token.address] =
        v.price / 10 ** (baseToken.decimals - v.token.decimals)
  })
  return res
}

// Checks correctness of ChainId of each token in each network
// Could be avoided for speed of work, but helps to find out difficult to catch bugs
function checkChainId(
  pools: RPool[],
  baseTokenOrNetworks: RToken | NetworkInfo[],
) {
  if (Array.isArray(baseTokenOrNetworks)) {
    baseTokenOrNetworks.forEach((n) => {
      if (n.chainId !== n.baseToken.chainId) {
        throw new Error(
          `Chain '${n.chainId}' has baseToken with '${n.baseToken.chainId}' that are not the same`,
        )
      }
    })
  }

  const chainIds: (string | number | undefined)[] = Array.isArray(
    baseTokenOrNetworks,
  )
    ? baseTokenOrNetworks.map((n) => n.chainId)
    : [baseTokenOrNetworks.chainId]
  const chainIdSet = new Set(chainIds)

  const checkToken = (t: RToken) => {
    if (!chainIdSet.has(t.chainId)) {
      throw new Error(
        `Token ${t.name}/${t.address} chainId='${
          t.chainId
        }' is not in list of possible chains: [${chainIds.join(', ')}]`,
      )
    }
  }

  pools.forEach((p) => {
    checkToken(p.token0)
    checkToken(p.token1)
  })
}
