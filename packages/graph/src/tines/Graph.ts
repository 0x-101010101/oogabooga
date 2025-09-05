import { AddressSet } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import invariant from 'tiny-invariant'
import { type Address, isAddressEqual } from 'viem'
import type { PoolLiquidityFilter, RouterConfig } from '../config'
import {
  calculateGasMargin,
  getBaseGasCost,
} from '../router/gas-helpers/gas-helper-config'
import { errorHandleWrap, routingErrorHandleWrap } from './ErrorHandler.js'
import { type RPool, setTokenId } from './RPool.js'
import { StableSwapRPool } from './StableSwapPool.js'
import {
  type MultiRoute,
  NoWayMultiRoute,
  type RouteLeg,
  type RouteStatus,
  type RToken,
} from './types.js'
import {
  ASSERT,
  closeValues,
  DEBUG,
  fastArrayMerge,
  getBigInt,
  insertSortByConfidence,
  mergeSortByConfidence,
  PriorityQueue,
} from './Utils.js'

const unpricedTokens = new Set<string>()

const ROUTER_DISTRIBUTION_PORTION = 65535

const MAX_PATH_LENGTH = 2

const MAX_PATHS_PER_TOKEN = 250

// Tines input info about blockchains
export interface NetworkInfo {
  chainId: number | string | undefined
  baseToken: RToken
  gasPrice: number
}
type PricePath = {
  price: number
  confidence: number
  pathId: string
  pathDescription: string
}

type QueueEntry = {
  vertex: Vertice
  pathId: string
  pathDescription: string
  confidence: number
}

export class Edge {
  pool: RPool
  vert0: Vertice
  vert1: Vertice

  canBeUsed: boolean
  direction: boolean
  amountInPrevious: number // How many liquidity were passed from vert0 to vert1
  amountOutPrevious: number // How many liquidity were passed from vert0 to vert1
  spentGas: number // How much gas was spent for this edge
  spentGasNew: number //  How much gas will be spent for this edge
  bestEdgeIncome: number // debug data

  constructor(p: RPool, v0: Vertice, v1: Vertice) {
    this.pool = p
    this.vert0 = v0
    this.vert1 = v1
    this.amountInPrevious = 0
    this.amountOutPrevious = 0
    this.canBeUsed = true
    this.direction = true
    this.spentGas = 0
    this.spentGasNew = 0
    this.bestEdgeIncome = 0
  }

  toVertice(): Vertice | null {
    if (this.amountInPrevious === 0) return null
    return this.direction ? this.vert1 : this.vert0
  }

  cleanTmpData() {
    this.amountInPrevious = 0
    this.amountOutPrevious = 0
    this.canBeUsed = true
    this.direction = true
    this.spentGas = 0
    this.spentGasNew = 0
    this.bestEdgeIncome = 0
    this.pool.cleanTmpData()
  }

  reserve(v: Vertice): bigint {
    return v === this.vert0 ? this.pool.getReserve0() : this.pool.getReserve1()
  }

  calcOutput(v: Vertice, amountIn: number): { out: number; gasSpent: number } {
    let res
    let gas
    if (v === this.vert1) {
      if (this.direction) {
        if (amountIn < this.amountOutPrevious) {
          const { inp, gasSpent } = this.pool.calcInByOut(
            this.amountOutPrevious - amountIn,
            true,
          )
          res = this.amountInPrevious - inp
          gas = gasSpent
        } else {
          const { out, gasSpent } = this.pool.calcOutByIn(
            amountIn - this.amountOutPrevious,
            false,
          )
          res = out + this.amountInPrevious
          gas = gasSpent
        }
      } else {
        const { out, gasSpent } = this.pool.calcOutByIn(
          this.amountOutPrevious + amountIn,
          false,
        )
        res = out - this.amountInPrevious
        gas = gasSpent
      }
    } else {
      if (this.direction) {
        const { out, gasSpent } = this.pool.calcOutByIn(
          this.amountInPrevious + amountIn,
          true,
        )
        res = out - this.amountOutPrevious
        gas = gasSpent
      } else {
        if (amountIn < this.amountInPrevious) {
          const { inp, gasSpent } = this.pool.calcInByOut(
            this.amountInPrevious - amountIn,
            false,
          )
          res = this.amountOutPrevious - inp
          gas = gasSpent
        } else {
          const { out, gasSpent } = this.pool.calcOutByIn(
            amountIn - this.amountInPrevious,
            true,
          )
          res = out + this.amountOutPrevious
          gas = gasSpent
        }
      }
    }

    // this.testApply(v, amountIn, out);

    return { out: res, gasSpent: gas - this.spentGas }
  }

  calcInput(v: Vertice, amountOut: number): { inp: number; gasSpent: number } {
    let res
    let gas
    if (v === this.vert1) {
      if (!this.direction) {
        if (amountOut < this.amountOutPrevious) {
          const { out, gasSpent } = this.pool.calcOutByIn(
            this.amountOutPrevious - amountOut,
            false,
          )
          res = this.amountInPrevious - out
          gas = gasSpent
        } else {
          const { inp, gasSpent } = this.pool.calcInByOut(
            amountOut - this.amountOutPrevious,
            true,
          )
          res = inp + this.amountInPrevious
          gas = gasSpent
        }
      } else {
        const { inp, gasSpent } = this.pool.calcInByOut(
          this.amountOutPrevious + amountOut,
          true,
        )
        res = inp - this.amountInPrevious
        gas = gasSpent
      }
    } else {
      if (!this.direction) {
        const { inp, gasSpent } = this.pool.calcInByOut(
          this.amountInPrevious + amountOut,
          false,
        )
        res = inp - this.amountOutPrevious
        gas = gasSpent
      } else {
        if (amountOut < this.amountInPrevious) {
          const { out, gasSpent } = this.pool.calcOutByIn(
            this.amountInPrevious - amountOut,
            true,
          )
          res = this.amountOutPrevious - out
          gas = gasSpent
        } else {
          const { inp, gasSpent } = this.pool.calcInByOut(
            amountOut - this.amountInPrevious,
            false,
          )
          res = inp + this.amountOutPrevious
          gas = gasSpent
        }
      }
    }

    // this.testApply(v, amountIn, out);

    return { inp: res, gasSpent: gas - this.spentGas }
  }

  checkMinimalLiquidityExceededAfterSwap(
    from: Vertice,
    amountOut: number,
  ): boolean {
    if (from === this.vert0) {
      const r1 = Number.parseInt(this.pool.getReserve1().toString(), 10)
      if (this.direction) {
        return r1 - amountOut - this.amountOutPrevious < this.pool.minLiquidity
      } else {
        return r1 - amountOut + this.amountOutPrevious < this.pool.minLiquidity
      }
    } else {
      const r0 = Number.parseInt(this.pool.getReserve0().toString(), 10)
      if (this.direction) {
        return r0 - amountOut + this.amountInPrevious < this.pool.minLiquidity
      } else {
        return r0 - amountOut - this.amountInPrevious < this.pool.minLiquidity
      }
    }
  }

  // doesn't used in production - just for testing
  testApply(from: Vertice, amountIn: number, amountOut: number) {
    invariant(this.amountInPrevious * this.amountOutPrevious >= 0)
    const inPrev = this.direction
      ? this.amountInPrevious
      : -this.amountInPrevious
    const outPrev = this.direction
      ? this.amountOutPrevious
      : -this.amountOutPrevious
    const to = from.getNeibour(this)
    let directionNew
    let amountInNew = 0
    let amountOutNew = 0
    if (to) {
      const inInc = from === this.vert0 ? amountIn : -amountOut
      const outInc = from === this.vert0 ? amountOut : -amountIn
      const inNew = inPrev + inInc
      const outNew = outPrev + outInc
      invariant(inNew * outNew >= 0)
      if (inNew >= 0) {
        directionNew = true
        amountInNew = inNew
        amountOutNew = outNew
      } else {
        directionNew = false
        amountInNew = -inNew
        amountOutNew = -outNew
      }
    } else logger.error('Error 221')

    if (directionNew) {
      const calc = this.pool.calcOutByIn(amountInNew, true).out
      const res = closeValues(amountOutNew, calc, 1e-6)
      if (!res)
        logger.info(
          'Err 225-1 !!',
          amountOutNew,
          calc,
          Math.abs(calc / amountOutNew - 1),
        )
      return res
    } else {
      const calc = this.pool.calcOutByIn(amountOutNew, false).out
      const res = closeValues(amountInNew, calc, 1e-6)
      if (!res)
        logger.info(
          'Err 225-2!!',
          amountInNew,
          calc,
          Math.abs(calc / amountInNew - 1),
        )
      return res
    }
  }

  applySwap(from: Vertice) {
    invariant(
      this.amountInPrevious * this.amountOutPrevious >= 0,
      `Previous amount larger greater than 0 ${this.amountInPrevious}, ${this.amountOutPrevious}`,
    )
    const inPrev = this.direction
      ? this.amountInPrevious
      : -this.amountInPrevious
    const outPrev = this.direction
      ? this.amountOutPrevious
      : -this.amountOutPrevious
    const to = from.getNeibour(this)
    const inInc =
      from === this.vert0 ? from.bestIncome : -(to as Vertice).bestIncome
    const outInc =
      from === this.vert0 ? (to as Vertice).bestIncome : -from.bestIncome
    const inNew = inPrev + inInc
    const outNew = outPrev + outInc
    if (inNew * outNew < 0) {
      throw new Error(
        `New amounts greater than 0, inNew=${inNew}, outNew=${outNew} ${this.pool.uniqueID()}`,
      )
    }
    if (inNew >= 0) {
      this.direction = true
      this.amountInPrevious = inNew
      this.amountOutPrevious = outNew
    } else {
      this.direction = false
      this.amountInPrevious = -inNew
      this.amountOutPrevious = -outNew
    }
    this.spentGas = this.spentGasNew

    ASSERT(
      () => {
        // Ignore if trying to swap an impossible path
        // This can occur when the path is not possible due to low liquidity
        if (this.amountInPrevious === 0 || this.amountOutPrevious === 0)
          return true

        let precision = Math.max(
          1 / this.amountOutPrevious,
          1 / this.amountInPrevious,
          1e-9,
        )
        if (precision === Number.POSITIVE_INFINITY) precision = 1e-9
        if (this.pool instanceof StableSwapRPool) {
          let price = this.pool.calcCurrentPriceWithoutFee(true)
          if (price < 1) price = 1 / price
          if (price > 1e8) {
            // precision degradation for extreme conditions. Almost impossible situation in production
            precision = 2e-3
          }
        }
        // if (this.pool instanceof CurveMultitokenPool)
        //   logger.info(this.amountInPrevious, this.amountOutPrevious, this.direction, this.pool.flow0, this.pool.flow1)
        if (this.direction) {
          const granularity = this.pool.granularity1()
          return closeValues(
            this.amountOutPrevious / granularity,
            this.pool.calcOutByIn(this.amountInPrevious, this.direction).out /
              granularity,
            precision,
          )
        } else {
          const granularity = this.pool.granularity0()
          return closeValues(
            this.amountInPrevious / granularity,
            this.pool.calcOutByIn(this.amountOutPrevious, this.direction).out /
              granularity,
            precision,
          )
        }
      },
      `Error 225,
        pool: ${this.pool.uniqueID()},
        amountInPrevious: ${this.amountInPrevious},
        amountOutPrevious: ${this.amountOutPrevious},
        inNew: ${inNew},
        outNew: ${outNew},
        inPrev: ${inPrev},
        outPrev: ${outPrev},
        inInc: ${inInc},
        outInc: ${outInc},
        direction: ${this.direction}`,
    )
    this.pool.setCurrentFlow(inNew, -outNew, this.spentGasNew)
  }
}

export class Vertice {
  token: RToken
  edges: Edge[]

  price: number
  priceConfidence?: number
  gasPrice: number

  bestIncome: number // temp data used for findBestPath algorithm
  gasSpent: number // temp data used for findBestPath algorithm
  bestTotal: number // temp data used for findBestPath algorithm
  bestSource: Edge | undefined // temp data used for findBestPath algorithm
  checkLine: number // debug data
  isConnected = false

  constructor(t: RToken) {
    this.token = t
    setTokenId(this.token)
    this.edges = []
    this.price = 0
    this.gasPrice = 0
    this.bestIncome = 0
    this.gasSpent = 0
    this.bestTotal = 0
    this.bestSource = undefined
    this.checkLine = -1
  }

  cleanTmpData() {
    this.bestIncome = 0
    this.gasSpent = 0
    this.bestTotal = 0
    this.bestSource = undefined
    this.checkLine = -1
  }

  getNeibour(e: Edge) {
    return e.vert0 === this ? e.vert1 : e.vert0
  }

  getOutputEdges(): Edge[] {
    return this.edges.filter((e) => {
      if (!e.canBeUsed) return false
      if (e.amountInPrevious === 0) return false
      if (e.direction !== (e.vert0 === this)) return false
      return true
    })
  }

  getInputEdges(): Edge[] {
    return this.edges.filter((e) => {
      if (!e.canBeUsed) return false
      if (e.amountInPrevious === 0) return false
      if (e.direction === (e.vert0 === this)) return false
      return true
    })
  }
}

export type PricingMode = 'stable' | 'optimal' | 'stable-enhanced'

export class Graph {
  vertices: Vertice[]
  edges: Edge[]
  private tokens: Map<string, Vertice>

  // Single network usage: (pools, baseToken, gasPrice)
  // Multiple Network usage: (pools, networks)
  constructor(
    pools: RPool[],
    start: RToken,
    baseTokenOrNetworks: RToken | NetworkInfo[],
    routerConfig: RouterConfig,
    gasPriceSingleNetwork?: number,
    minPriceLiquidity = 0,
  ) {
    const networks: NetworkInfo[] = Array.isArray(baseTokenOrNetworks)
      ? baseTokenOrNetworks
      : [
          {
            chainId: baseTokenOrNetworks.chainId,
            baseToken: baseTokenOrNetworks,
            //baseTokenPrice: 1,
            gasPrice: gasPriceSingleNetwork || 0,
          },
        ]

    setTokenId(...networks.map((n) => n.baseToken))
    this.vertices = []
    this.edges = []
    this.tokens = new Map()
    pools.forEach((p) => {
      const v0 = this.getOrCreateVertice(p.token0)
      const v1 = this.getOrCreateVertice(p.token1)
      const edge = new Edge(p, v0, v1)
      v0.edges.push(edge)
      v1.edges.push(edge)
      this.edges.push(edge)
    })

    const startV = this.getVert(start)
    if (startV !== undefined) {
      switch (routerConfig.pricingMode) {
        case 'optimal':
          this.disableLowLiquidityPools(
            networks,
            routerConfig.poolLiquidityFilter,
            minPriceLiquidity,
          )
          this.setPricesOptimalBF(startV, networks)
          break
        case 'stable':
          this.setPricesStable(startV, 1, networks, minPriceLiquidity)
          break
        case 'stable-enhanced':
          this.disableLowLiquidityPools(
            networks,
            routerConfig.poolLiquidityFilter,
            minPriceLiquidity,
          )
          this.setPricesStableEnhanced(startV, 1, networks, minPriceLiquidity)
          break
        default:
          throw routerConfig.pricingMode satisfies never
      }
    }
  }

  disableLowLiquidityPools(
    networks: NetworkInfo[],
    poolLiquidityFilter: PoolLiquidityFilter,
    minPriceLiquidity = 0,
  ) {
    const stable = this.vertices.find((v) =>
      isAddressEqual(v.token.address, poolLiquidityFilter.stablePricingBase),
    )
    invariant(stable)
    // Get all prices in USDT with 6 decimals
    this.setPricesStable(stable, 1, networks, minPriceLiquidity)
    // Disable pools with low liquidity relative to stable
    // Needs at least 1000 USD on each side
    const limit = poolLiquidityFilter.minLiquidityUSD
    for (const edge of this.edges) {
      const [res0USD, res1USD] = [
        (Number(edge.reserve(edge.vert0)) * edge.vert0.price) /
          10 ** stable.token.decimals,
        (Number(edge.reserve(edge.vert1)) * edge.vert1.price) /
          10 ** stable.token.decimals,
      ]
      if (edge.vert0.price <= 0 || edge.vert1.price <= 0) continue
      if (res0USD < limit || res1USD < limit) {
        edge.canBeUsed = false
      } else {
        // logger.debug(
        //   'Prices used',
        //   edge.pool.address,
        //   edge.vert0.token.symbol,
        //   edge.vert1.token.symbol,
        //   res0USD,
        //   res1USD,
        // )
      }
    }
  }

  getVert(t: RToken): Vertice | undefined {
    return this.tokens.get(t.tokenId as string)
  }

  cleanTmpData() {
    this.edges.forEach((e) => {
      e.cleanTmpData()
    })
    this.vertices.forEach((v) => {
      v.cleanTmpData()
    })
  }

  // Set prices using greedy algorithm
  setPricesStable(
    from: Vertice,
    price: number,
    networks: NetworkInfo[],
    minLiquidity = 0,
  ) {
    const processedVert = new Set<Vertice>()
    type ValuedEdge = [number, Edge]
    let nextEdges: ValuedEdge[] = []

    function addVertice(v: Vertice, price: number) {
      v.price = price
      const newEdges = v.edges
        .filter((e) => !processedVert.has(v.getNeibour(e) as Vertice))
        .filter((e) => e.canBeUsed)
        .map((e) => {
          const liquidity = price * Number(e.reserve(v))
          return [liquidity, e] as ValuedEdge
        })
        // Remove pools with 0 liquidity
        .filter(
          ([liquidity, e]) =>
            liquidity > minLiquidity || e.pool.alwaysAppropriateForPricing(),
        )
      nextEdges = fastArrayMerge(nextEdges, newEdges)
      processedVert.add(v)
    }

    logger.debug(`Pricing: Initial token ${from.token.symbol} price=${price}`)
    addVertice(from, price)
    while (nextEdges.length > 0) {
      const [liquidity, bestEdge] = nextEdges.pop() as ValuedEdge
      const [vFrom, vTo] = processedVert.has(bestEdge.vert1)
        ? [bestEdge.vert1, bestEdge.vert0]
        : [bestEdge.vert0, bestEdge.vert1]
      if (processedVert.has(vTo)) continue
      try {
        const p = bestEdge.pool.calcCurrentPriceWithoutFee(
          vFrom === bestEdge.vert1,
        )
        if (p === 0) continue

        logger.debug(
          `Pricing: + Token ${vTo.token.symbol} price=${vFrom.price * p}` +
            ` from ${vFrom.token.symbol} pool=${bestEdge.pool.address} liquidity=${liquidity}`,
        )
        addVertice(vTo, vFrom.price * p)
      } catch (err) {
        // Continue next for popping
        logger.debug(
          `Failed to get pricing for pool so skipping: ${err}`,
          err,
          bestEdge.pool,
        )
      }
    }

    const gasPrice = new Map<number | string | undefined, number>()
    networks.forEach((n) => {
      const vPrice = this.getVert(n.baseToken)?.price || 0
      gasPrice.set(n.chainId, n.gasPrice * vPrice)
    })

    processedVert.forEach((v) => {
      const gasPriceChainId = gasPrice.get(v.token.chainId) as number
      if (gasPriceChainId === undefined)
        logger.error(
          `Error 427: token {${v.token.address} ${v.token.symbol}}` +
            ` has unknown chainId ${v.token.chainId} (${typeof v.token
              .chainId}).` +
            `Known chainIds: ${Array.from(gasPrice.keys()).map(
              (k) => `"${k}"(${typeof k})`,
            )}`,
        )
      if (v.price === 0)
        if (!unpricedTokens.has(v.token.address.toLowerCase())) {
          logger.error(
            `Error 428: token {${v.token.address} ${v.token.symbol} ${v.token.chainId}} was not priced`,
          )
          unpricedTokens.add(v.token.address.toLowerCase())
        }
      v.gasPrice = gasPriceChainId / v.price
    })
  }

  /**
   * Dijkstras implementation
   */
  setPricesOptimal(from: Vertice, networks: NetworkInfo[], minLiquidity = 0) {
    // Setup
    const distance = new Map<Vertice, number>([
      ...this.vertices.map((v) => [v, Number.POSITIVE_INFINITY] as const),
      [from, 0],
    ])
    // Min-priority-queue
    const queue = new PriorityQueue<Vertice>(
      // Safe to assert
      (a, b) => distance.get(a)! > distance.get(b)!,
    )
    queue.push(from)
    const visited = new Set<Vertice>()
    const predecessor = new Map<Vertice, Vertice>()

    // Main loop
    while (!queue.isEmpty()) {
      const vFrom = queue.pop()! // cannot be empty, already checked
      visited.add(vFrom)
      // TODO: add liquidity filters
      const unvisitedNeighbours = vFrom.edges
        .map((e) => [vFrom.getNeibour(e), e] as const)
        .filter(([v, e]) => {
          // Not visited
          if (visited.has(v)) return false
          // Is it appropriate for pricing?
          if (e.pool.alwaysAppropriateForPricing()) return true
          // Is it usable?
          if (!e.canBeUsed) return false

          const liquidity =
            Math.exp(-distance.get(vFrom)!) * Number(e.reserve(v))
          return liquidity > minLiquidity
        })

      for (const [vTo, e] of unvisitedNeighbours) {
        try {
          const price = e.pool.calcCurrentPriceWithoutFee(vFrom === e.vert1)
          if (price > 1e20 || price < 1e-20) {
            // TODO: make price range configurable
            logger.debug(
              'Price out of range:',
              vFrom.token.symbol,
              vTo.token.symbol,
              price,
              e.pool.address,
              e.pool.poolType(),
            )
            continue
          }
          if (price === 0) continue
          const weight = -Math.log(price)
          const distCurr = distance.get(vFrom)
          invariant(distCurr !== undefined, 'Distance not found for vertex')
          const newDist = distCurr + weight
          if (newDist < distance.get(vTo)!) {
            distance.set(vTo, newDist)
            predecessor.set(vTo, vFrom)
            queue.push(vTo)
          }
        } catch (err) {
          // Continue to next edge
          logger.debug(
            `Failed to get pricing for pool so skipping: ${err}`,
            err,
          )
        }
      }
    }

    // Apply all optimal pricing to valid tokens
    for (const [v, dist] of distance
      .entries()
      .filter(([, dist]) => dist !== Number.POSITIVE_INFINITY)) {
      v.price = Math.exp(-dist)
      logger.debug(
        `Pricing: + Token ${v.token.symbol} price=${v.price} from ${predecessor.get(v)?.token.symbol}`,
      )
    }

    this.setGasPrices(networks)
  }

  /**
   * Bellman-Ford implementation
   */
  setPricesOptimalBF(from: Vertice, networks: NetworkInfo[]) {
    // Setup
    const distance = new Map<Vertice, number>([
      ...this.vertices.map((v) => [v, Number.POSITIVE_INFINITY] as const),
      [from, 0],
    ])
    const predecessor = new Map<Vertice, Vertice>()
    const validEdges = this.edges.filter((e) => e.canBeUsed)

    function relax(edge: Edge, direction: boolean): boolean {
      try {
        const [vFrom, vTo, price] = [
          direction ? edge.vert1 : edge.vert0,
          direction ? edge.vert0 : edge.vert1,
          edge.pool.calcCurrentPriceWithoutFee(direction),
        ]
        // if (price < 1e-10 || price > 1e10) {
        //   // console.log('Invalid price', price)
        //   return false
        // }
        const currDist = distance.get(vFrom)
        if (currDist !== undefined && currDist < Number.POSITIVE_INFINITY) {
          const weight = -Math.log(price)
          // const MAX_WEIGHT = 50 // e^50 ≈ 5e21, e^-50 ≈ 2e-22
          // const clampedWeight = Math.max(
          //   -MAX_WEIGHT,
          //   Math.min(MAX_WEIGHT, weight),
          // )
          const newDist = currDist + weight
          if (newDist < distance.get(vTo)!) {
            distance.set(vTo, newDist)
            predecessor.set(vTo, vFrom)
            return true
          }
        }
        return false
      } catch (error) {
        logger.debug(
          `Failed to get pricing for pool so skipping: ${error}`,
          error,
        )
        return false
      }
    }

    // Main loop
    for (let i = 0; i < this.vertices.length - 1; i++) {
      let updated = false
      for (const edge of validEdges) {
        if (relax(edge, true)) updated = true
        if (relax(edge, false)) updated = true
      }
      if (!updated) break
    }

    // Apply all optimal pricing to valid tokens
    for (const [v, dist] of distance
      .entries()
      .filter(([, dist]) => dist < Number.POSITIVE_INFINITY)) {
      v.price = Math.exp(-dist)
      // }
      logger.info(
        `Pricing: + Token ${v.token.symbol} price=${v.price} ${dist} from ${predecessor.get(v)?.token.symbol}`,
      )
    }

    this.setGasPrices(networks)
  }

  setPricesStableEnhanced(
    from: Vertice,
    startPrice: number,
    networks: NetworkInfo[],
    minLiquidity = 0,
    maxPathsPerToken = MAX_PATHS_PER_TOKEN,
  ) {
    this.identifyConnectedVertices(from)

    const tokenPricePaths = this.createPricePaths(
      from,
      startPrice,
      minLiquidity,
      maxPathsPerToken,
    )

    const pricingResults = this.aggregatePricesV2(tokenPricePaths)

    const fallbackPricingResults = this.getPricingResultsForUnpricedTokens()

    const finalResults = new Map([...pricingResults, ...fallbackPricingResults])

    for (const [tokenId, { price, confidence }] of finalResults.entries()) {
      const vertex = this.tokens.get(tokenId)
      if (!vertex) continue
      vertex.price = price
      vertex.priceConfidence = confidence
    }

    this.setGasPrices(networks)

    DEBUG(() => {
      const disconnectedCount = this.vertices.filter(
        (v) => !v.isConnected,
      ).length
      const unpricedCount = this.vertices.filter(
        (v) => !v.price && v.isConnected,
      ).length

      logger.debug(`\n[ENHANCED PRICING] === PRICING SUMMARY ===`)
      logger.debug(
        `Connected vertices: ${this.vertices.length - disconnectedCount} / ${this.vertices.length}`,
      )
      logger.debug(
        `Priced tokens: ${this.vertices.filter((v) => v.price > 0).length} / ${this.vertices.length}`,
      )
      logger.debug(
        `Connected but unpriced: ${unpricedCount} / ${this.vertices.length - disconnectedCount}`,
      )
      logger.debug('\n[ENHANCED PRICING] === PRICING SUMMARY ===')
      logger.debug(
        `Total tokens priced: ${this.vertices.filter((v) => v.price > 0).length} / ${this.vertices.length}`,
      )
      this.vertices
        .filter((v) => v.price > 0)
        .forEach((v) => {
          logger.debug(
            `${v.token.symbol}: ${v.price} (confidence: ${v.priceConfidence || 'N/A'})`,
          )
        })
    })

    return {
      getPriceReasoning: (tokenAddress: string): string[] => {
        const vertex = this.vertices.find((v) =>
          isAddressEqual(v.token.address as Address, tokenAddress as Address),
        )

        if (!vertex) {
          return [`Token with address ${tokenAddress} not found in the graph`]
        }

        const priceData = tokenPricePaths.get(vertex.token.tokenId as string)
        if (!priceData || priceData.length === 0) {
          return [
            `No price data available for ${vertex.token.symbol} (${tokenAddress})`,
          ]
        }

        const lines: string[] = []
        lines.push(
          `Token ${vertex.token.symbol} (${vertex.token.address}) final price: ${vertex.price}`,
        )
        lines.push(`Confidence interval: ±${vertex.priceConfidence || 'N/A'}`)
        lines.push(`\nPrices discovered through ${priceData.length} paths:`)

        const sortedPaths = [...priceData].sort(
          (a, b) => a.confidence - b.confidence,
        )

        sortedPaths.forEach((path, i) => {
          lines.push(`\nPath ${i + 1}:`)
          lines.push(`  Price: ${path.price}`)
          lines.push(`  Confidence: ${path.confidence}`)
          lines.push(`  Path: ${path.pathDescription}`)
        })

        return lines
      },
    }
  }

  getPricingResultsForUnpricedTokens(): Map<
    string,
    { price: number; confidence: number }
  > {
    const pricingResults = new Map<
      string,
      { price: number; confidence: number }
    >()
    const MAX_FALLBACK_PRICING_ROUNDS = 5
    let totalNewlyPriced = 0
    let fallbackRound = 1
    let newlyPriced

    do {
      newlyPriced = this.applyFallbackPricing(pricingResults)
      totalNewlyPriced += newlyPriced
      logger.debug(
        `[FALLBACK PRICING] Round ${fallbackRound}: newly priced ${newlyPriced} tokens`,
      )
      fallbackRound++
    } while (newlyPriced > 0 && fallbackRound <= MAX_FALLBACK_PRICING_ROUNDS)

    if (totalNewlyPriced > 0) {
      logger.debug(
        `[FALLBACK PRICING] Total newly priced tokens: ${totalNewlyPriced}`,
      )
    }

    return pricingResults
  }

  applyFallbackPricing(
    pricingResults: Map<string, { price: number; confidence: number }>,
  ): number {
    let newlyPricedCount = 0
    const confidenceDecreaseRate = 0.8
    const defaultConfidence = 0.5

    const processedVertices = new Set<string>()
    type ValuedEdge = [number, Edge]
    let nextEdges: ValuedEdge[] = []

    function addVertice(v: Vertice, price: number) {
      // Find edges to unpriced vertices
      const newEdges = v.edges
        .filter((e) => {
          const neighbor = v.getNeibour(e)
          return (
            neighbor?.isConnected &&
            !processedVertices.has(neighbor.token.tokenId as string) &&
            neighbor.price === 0 &&
            !pricingResults.has(neighbor.token.tokenId as string)
          )
        })
        .map((e) => {
          const liquidity = price * Number(e.reserve(v))
          return [liquidity, e] as ValuedEdge
        })
      nextEdges = fastArrayMerge(nextEdges, newEdges)
    }

    // Start with all vertices that are already priced
    this.vertices.forEach((v) => {
      if (v.price > 0) {
        processedVertices.add(v.token.tokenId as string)
        addVertice(v, v.price)
      }
    })

    // Also include vertices priced in this round
    for (const [tokenId, { price }] of pricingResults.entries()) {
      const vertex = this.tokens.get(tokenId)
      if (vertex && !processedVertices.has(tokenId)) {
        processedVertices.add(tokenId)
        addVertice(vertex, price)
      }
    }

    // Process edges in order of liquidity (highest first)
    while (nextEdges.length > 0) {
      const [liquidity, bestEdge] = nextEdges.pop() as ValuedEdge
      const [vFrom, vTo] = processedVertices.has(
        bestEdge.vert1.token.tokenId as string,
      )
        ? [bestEdge.vert1, bestEdge.vert0]
        : [bestEdge.vert0, bestEdge.vert1]

      if (processedVertices.has(vTo.token.tokenId as string)) continue

      errorHandleWrap(
        () => {
          const direction = vFrom === bestEdge.vert1
          const exchangeRate =
            bestEdge.pool.calcCurrentPriceWithoutFee(direction)
          if (exchangeRate === 0) return

          // Get the price and confidence of the source vertex
          const fromPriceData = pricingResults.get(
            vFrom.token.tokenId as string,
          )
          const fromPrice = vFrom.price || fromPriceData?.price
          const fromConfidence =
            vFrom.priceConfidence || fromPriceData?.confidence

          if (!fromPrice) return

          const newPrice = direction
            ? fromPrice / exchangeRate
            : fromPrice * exchangeRate

          const newConfidence = fromConfidence
            ? fromConfidence * confidenceDecreaseRate
            : newPrice * defaultConfidence

          pricingResults.set(vTo.token.tokenId as string, {
            price: newPrice,
            confidence: newConfidence,
          })

          processedVertices.add(vTo.token.tokenId as string)
          newlyPricedCount++

          logger.debug(
            `[FALLBACK PRICING] Priced ${vTo.token.symbol} at ${newPrice} from ${vFrom.token.symbol}` +
              ` via pool ${bestEdge.pool.address} (liquidity: ${liquidity})`,
          )

          // Add newly priced vertex to continue propagating prices
          addVertice(vTo, newPrice)
        },
        () => {
          logger.debug(
            `[ENHANCED PRICING] Error applying fallback price from ${vFrom.token.symbol} to ${vTo.token.symbol}: ${bestEdge.pool.address}`,
          )
        },
      )
    }

    return newlyPricedCount
  }

  identifyConnectedVertices(startVertex: Vertice): void {
    this.vertices.forEach((v) => {
      v.isConnected = false
    })

    const visited = new Set<string>()
    const queue: Vertice[] = [startVertex]

    startVertex.isConnected = true
    visited.add(startVertex.token.address)

    while (queue.length > 0) {
      const current = queue.shift()!

      current.edges.forEach((edge) => {
        const neighbor = current.getNeibour(edge)
        if (!neighbor || !neighbor.token.address) return

        const neighborAddress = neighbor.token.address
        if (visited.has(neighborAddress)) return

        neighbor.isConnected = true
        visited.add(neighborAddress)
        queue.push(neighbor)
      })
    }

    const connectedCount = this.vertices.filter((v) => v.isConnected).length
    logger.debug(
      `[CONNECTIVITY] Identified ${connectedCount} connected vertices out of ${this.vertices.length}`,
    )
  }

  createPricePaths(
    from: Vertice,
    price: number,
    minLiquidity: number,
    maxPathsPerToken: number,
  ) {
    const processedPaths = new Set<string>()
    const tokenPricePaths = new Map<string, PricePath[]>()
    let queue: QueueEntry[] = []

    logger.debug(
      `[ENHANCED PRICING] Starting price discovery from ${from.token.symbol} with initial price ${price}`,
    )

    tokenPricePaths.set(from.token.tokenId as string, [
      {
        price: price,
        confidence: 1,
        pathId: `${from.token.tokenId}`,
        pathDescription: `Initial price for ${from.token.symbol}`,
      },
    ])

    from.price = price

    queue.push({
      vertex: from,
      pathId: `${from.token.tokenId}`,
      pathDescription: `Initial ${from.token.symbol}`,
      confidence: 1,
    })

    while (queue.length > 0) {
      const { vertex, pathId, pathDescription } = queue.shift()!

      const pathLength = pathId.split('-').length
      if (pathLength > MAX_PATH_LENGTH - 1) {
        logger.debug(
          `[ENHANCED PRICING] Path too long, skipping further exploration: ${pathDescription}`,
        )
        continue
      }

      const vertexPathId = `${vertex.token.tokenId}-${pathId}`

      if (processedPaths.has(vertexPathId)) continue
      processedPaths.add(vertexPathId)

      const prices = tokenPricePaths.get(vertex.token.tokenId as string) || []
      const pricePath = prices.find((p) => p.pathId === pathId)
      if (!pricePath) continue

      const currentPrice = pricePath.price

      logger.debug(
        `[ENHANCED PRICING] Processing ${vertex.token.symbol} via path: ${pathDescription}`,
      )
      logger.debug(
        `[ENHANCED PRICING] Current price: ${currentPrice}, exploring edges: ${vertex.edges.length}`,
      )

      const edgesByDestToken = new Map<
        string,
        Array<{
          edge: Edge
          newPrice: number
          confidence: number
        }>
      >()

      vertex.edges.forEach((edge) => {
        const neighborVertex = vertex.getNeibour(edge)
        if (!neighborVertex) return

        if (pathId.includes(neighborVertex.token.tokenId as string)) {
          logger.debug(
            `[ENHANCED PRICING] Skipping edge that would create a cycle: ${vertex.token.symbol} -> ${neighborVertex.token.symbol}`,
          )
          return
        }
        if (!edge.canBeUsed) return

        errorHandleWrap(
          () => {
            const exchangeRate = edge.pool.calcCurrentPriceWithoutFee(
              vertex === edge.vert1,
            )

            const fromDecimals = vertex.token.decimals
            const scaleFactor = BigInt(10 ** (18 - fromDecimals))

            const scaledReserve =
              edge.reserve(vertex) < 0n
                ? 10n ** 24n // 1M in 18 decimals
                : edge.reserve(vertex) * scaleFactor

            const liquidity = currentPrice * Number(scaledReserve)

            if (
              liquidity < minLiquidity &&
              !edge.pool.alwaysAppropriateForPricing()
            ) {
              logger.debug(
                `[ENHANCED PRICING] Skipping low liquidity edge from ${vertex.token.symbol} to ${neighborVertex.token.symbol}, liquidity: ${liquidity}`,
              )
              return
            }

            const newPrice = currentPrice * exchangeRate

            const neighborVertexId = neighborVertex.token.tokenId as string
            if (!edgesByDestToken.has(neighborVertexId)) {
              edgesByDestToken.set(neighborVertexId, [])
            }

            edgesByDestToken.get(neighborVertexId)!.push({
              edge,
              newPrice,
              confidence: liquidity,
            })
          },
          () => {
            logger.debug(
              `[ENHANCED PRICING] Error calculating price from ${vertex.token.symbol} to ${neighborVertex.token.symbol}: ${edge.pool.address}`,
            )
          },
        )
      })

      logger.debug(
        `[ENHANCED PRICING] Vertex ${vertex.token.symbol} added token edges for: ${edgesByDestToken.keys().toArray().join(', ')}`,
      )

      const newPathsToAdd: QueueEntry[] = []

      for (const [neighborVertexId, edges] of edgesByDestToken.entries()) {
        if (edges.length === 0) continue

        const neighborVertex = this.tokens.get(neighborVertexId)
        if (!neighborVertex) continue

        const tempAggregationMap = new Map<string, PricePath[]>()

        const tempPaths: PricePath[] = []

        edges.forEach(({ edge, newPrice, confidence }) => {
          tempPaths.push({
            price: newPrice,
            confidence,
            pathId: edge.pool.uniqueID(),
            pathDescription: edge.pool.address,
          })
        })

        tempAggregationMap.set(neighborVertexId, tempPaths)

        const aggregationResult = this.aggregatePricesV2(tempAggregationMap)
        const aggregatedData = aggregationResult.get(neighborVertexId)

        if (!aggregatedData) continue

        const poolIds = edges.map((e) => e.edge.pool.uniqueID()).join('+')
        const newPathId = `${neighborVertexId}-${pathId}`
        const newPathDescription = `${pathDescription} -> ${neighborVertex.token.symbol} (via ${edges.length} pools: ${poolIds})`

        const neighborPaths = tokenPricePaths.get(neighborVertexId) || []

        insertSortByConfidence(
          neighborPaths,
          {
            price: aggregatedData.price,
            confidence: aggregatedData.confidence,
            pathId: newPathId,
            pathDescription: newPathDescription,
          },
          maxPathsPerToken,
        )

        if (neighborPaths.length > maxPathsPerToken) {
          neighborPaths.sort((a, b) => a.confidence - b.confidence)
          neighborPaths.length = maxPathsPerToken
        }

        tokenPricePaths.set(neighborVertexId, neighborPaths)
        if (pathLength <= MAX_PATH_LENGTH) {
          newPathsToAdd.push({
            vertex: neighborVertex,
            pathId: newPathId,
            pathDescription: newPathDescription,
            confidence: aggregatedData.confidence,
          })
        }
      }

      if (newPathsToAdd.length > 0) {
        queue = mergeSortByConfidence(queue, newPathsToAdd)
      }
    }

    logger.debug('\n[ENHANCED PRICING] === ALL DISCOVERED PRICE PATHS ===')
    if (logger.level === 'debug') {
      for (const [tokenId, paths] of tokenPricePaths.entries()) {
        const tokenSymbol = this.tokens.get(tokenId)?.token.symbol || tokenId
        logger.debug(
          `\n[ENHANCED PRICING] Token: ${tokenSymbol} (${paths.length} paths)`,
        )
        paths.forEach((path, i) => {
          logger.debug(
            `  [${i + 1}] Price: ${path.price}, Confidence: ${path.confidence}`,
          )
          logger.debug(`      Path: ${path.pathDescription}`)
        })
      }
    }

    return tokenPricePaths
  }

  aggregatePricesV2(
    tokenPricePaths: Map<string, PricePath[]>,
  ): Map<string, Pick<PricePath, 'confidence' | 'price'>> {
    const results = new Map<string, Pick<PricePath, 'confidence' | 'price'>>()

    for (const [tokenId, priceData] of tokenPricePaths.entries()) {
      if (priceData.length === 0) continue

      const tokenSymbol = this.tokens.get(tokenId)?.token.symbol || tokenId

      logger.debug(
        `\n[ENHANCED PRICING] Aggregating ${priceData.length} prices for ${tokenSymbol}`,
      )

      const votes: Array<{ value: number; source: string }> = []

      const maxConfidence = Math.max(...priceData.map((p) => p.confidence))

      priceData.forEach(({ price, confidence, pathDescription }) => {
        const normalizedConfidence = Math.min(
          price * 0.1, // Cap at 10% of price
          (confidence / maxConfidence) * price * 0.2, // Scale by max confidence, cap at 20% of price
        )

        logger.debug(
          `[ENHANCED PRICING] ${tokenSymbol} price path: ${price}, confidence: ${confidence}, normalized: ${normalizedConfidence}`,
        )

        votes.push({ value: price, source: `${pathDescription} (center)` })
        votes.push({
          value: price - normalizedConfidence,
          source: `${pathDescription} (lower)`,
        })
        votes.push({
          value: price + normalizedConfidence,
          source: `${pathDescription} (upper)`,
        })
      })

      votes.sort((a, b) => a.value - b.value)

      const medianIndex = Math.floor(votes.length / 2)
      invariant(votes[medianIndex] !== undefined)
      const finalPrice = votes[medianIndex].value

      const lowerIndex = Math.floor(votes.length * 0.25)
      const upperIndex = Math.floor(votes.length * 0.75)
      invariant(votes[lowerIndex] !== undefined)
      invariant(votes[upperIndex] !== undefined)
      const lowerBound = votes[lowerIndex].value
      const upperBound = votes[upperIndex].value

      const lowerDistance = Math.abs(finalPrice - lowerBound)
      const upperDistance = Math.abs(upperBound - finalPrice)
      const confidence = Math.max(lowerDistance, upperDistance)

      results.set(tokenId, { price: finalPrice, confidence })

      const relativeConfidence = confidence / finalPrice
      logger.debug(`[ENHANCED PRICING] ${tokenSymbol} final price calculation:`)
      logger.debug(`  Total votes: ${votes.length}`)
      logger.debug(
        `  Median price (index ${medianIndex}): ${finalPrice} from ${votes[medianIndex]?.source}`,
      )
      logger.debug(
        `  25th percentile (index ${lowerIndex}): ${lowerBound} from ${votes[lowerIndex]?.source}`,
      )
      logger.debug(
        `  75th percentile (index ${upperIndex}): ${upperBound} from ${votes[upperIndex]?.source}`,
      )
      logger.debug(
        `  Confidence interval: ${confidence} (${relativeConfidence * 100}% of price)`,
      )
    }

    return results
  }

  setGasPrices(networks: NetworkInfo[]) {
    const gasPrice = new Map<number | string | undefined, number>()
    networks.forEach((n) => {
      const vPrice = this.getVert(n.baseToken)?.price || 0
      gasPrice.set(n.chainId, n.gasPrice * vPrice)
    })

    this.vertices.forEach((v) => {
      const gasPriceChainId = gasPrice.get(v.token.chainId) as number
      if (gasPriceChainId === undefined)
        logger.debug(
          `Error 427: token {${v.token.address} ${v.token.symbol}}` +
            ` has unknown chainId ${v.token.chainId}`,
        )
      if (v.price === 0)
        if (!unpricedTokens.has(v.token.address.toLowerCase())) {
          logger.debug(
            `Error 428: token {${v.token.address} ${v.token.symbol} ${v.token.chainId}} was not priced`,
          )
          unpricedTokens.add(v.token.address.toLowerCase())
        }
      v.gasPrice = gasPriceChainId / v.price
    })
  }

  // Set prices using greedy algorithm
  setPricesStableInsideChain(from: Vertice, price: number, gasPrice: number) {
    const processedVert = new Set()
    let nextEdges: Edge[] = []
    const edgeValues = new Map<Edge, number>()
    const value = (e: Edge): number => edgeValues.get(e) as number

    function addVertice(v: Vertice, price: number, gasPrice: number) {
      v.price = price
      v.gasPrice = gasPrice
      const newEdges = v.edges.filter((e) => {
        const newV = v.getNeibour(e)
        return (
          newV?.token.chainId === v.token.chainId &&
          !processedVert.has(v.getNeibour(e) as Vertice)
        )
      })
      newEdges.forEach((e) => {
        edgeValues.set(e, price * Number.parseInt(e.reserve(v).toString(), 10))
      })
      newEdges.sort((e1, e2) => value(e1) - value(e2))
      const res: Edge[] = []
      while (nextEdges.length && newEdges.length) {
        if (value(nextEdges[0] as Edge) < value(newEdges[0] as Edge))
          res.push(nextEdges.shift() as Edge)
        else res.push(newEdges.shift() as Edge)
      }
      nextEdges = [...res, ...nextEdges, ...newEdges]
      processedVert.add(v)
    }

    addVertice(from, price, gasPrice)
    while (nextEdges.length > 0) {
      const bestEdge = nextEdges.pop() as Edge
      const [vFrom, vTo] = processedVert.has(bestEdge.vert1)
        ? [bestEdge.vert1, bestEdge.vert0]
        : [bestEdge.vert0, bestEdge.vert1]
      if (processedVert.has(vTo)) continue
      const p = bestEdge.pool.calcCurrentPriceWithoutFee(
        vFrom === bestEdge.vert1,
      )
      addVertice(vTo, vFrom.price * p, vFrom.gasPrice / p)
    }
  }

  // Set prices by search in depth
  setPrices(from: Vertice, price: number, gasPrice: number) {
    if (from.price !== 0) return
    from.price = price
    from.gasPrice = gasPrice
    const edges = from.edges
      .map((e): [Edge, number] => [
        e,
        Number.parseInt(e.reserve(from).toString(), 10),
      ])
      .sort(([, r1], [, r2]) => r2 - r1)
    edges.forEach(([e]) => {
      const v = e.vert0 === from ? e.vert1 : e.vert0
      if (v.price !== 0) return
      const p = e.pool.calcCurrentPriceWithoutFee(from === e.vert1)
      this.setPrices(v, price * p, gasPrice / p)
    })
  }

  getOrCreateVertice(token: RToken) {
    let vert = this.getVert(token)
    if (vert) return vert
    vert = new Vertice(token)
    this.vertices.push(vert)
    this.tokens.set(token.tokenId as string, vert)
    return vert
  }

  findBestPathExactIn(
    from: RToken,
    to: RToken,
    amountIn: number,
  ):
    | {
        path: Edge[]
        output: number
        gasSpent: number
        totalOutput: number
      }
    | undefined {
    const start = this.getVert(from)
    const finish = this.getVert(to)
    if (!start || !finish || Number.isNaN(finish.price)) return undefined

    this.edges.forEach((e) => {
      e.bestEdgeIncome = 0
      e.spentGasNew = 0
    })
    this.vertices.forEach((v) => {
      v.bestIncome = 0
      v.gasSpent = 0
      v.bestTotal = 0
      v.bestSource = undefined
      v.checkLine = -1
    })
    start.bestIncome = amountIn
    start.bestTotal = amountIn
    const processedVert = new Set<Vertice>()
    const nextVertList = [start] // TODO: Use sorted Set!

    let debug_info = ''
    let checkLine = 0
    for (;;) {
      let closestVert: Vertice | undefined
      let closestTotal: number | undefined
      let closestPosition = 0
      nextVertList.forEach((v, i) => {
        if (closestTotal === undefined || v.bestTotal > closestTotal) {
          closestTotal = v.bestTotal
          closestVert = v
          closestPosition = i
        }
      })

      if (!closestVert) return undefined

      closestVert.checkLine = checkLine++

      if (closestVert === finish) {
        const bestPath: Edge[] = []
        for (
          let v: Vertice | undefined = finish;
          v?.bestSource;
          v = v.getNeibour(v.bestSource)
        ) {
          bestPath.unshift(v.bestSource)
        }
        DEBUG(() => logger.info(debug_info))
        return {
          path: bestPath,
          output: finish.bestIncome,
          gasSpent: finish.gasSpent,
          totalOutput: finish.bestTotal,
        }
      }
      nextVertList.splice(closestPosition, 1)

      closestVert.edges.forEach((e) => {
        const v2 = closestVert === e.vert0 ? e.vert1 : e.vert0
        if (processedVert.has(v2)) return
        // multitoken pool protection. Don't use two pools from one multipool in one path (but is possible in
        // different paths => in one route). It is not better then use one pool (For curve at least)
        // and it is calculated wrong (with no flow applying)
        if (
          e.pool.address === (closestVert as Vertice).bestSource?.pool.address
        )
          return

        let newIncome = 0
        let gas = 0
        let skip = false

        routingErrorHandleWrap(
          () => {
            const { out, gasSpent } = e.calcOutput(
              closestVert as Vertice,
              (closestVert as Vertice).bestIncome,
            )
            if (!Number.isFinite(out) || !Number.isFinite(gasSpent)) {
              // Math errors protection - skip this edge
              skip = true
              return
            }

            newIncome = out
            gas = gasSpent
          },
          (_err) => {
            // Known errors: no logging, but still mark edge as failed
            e.bestEdgeIncome = -1
            skip = true
          },
          (_err) => {
            // Unknown errors: log and mark edge as failed
            logger.error('calcOutput error', _err, {
              poolAddress: e.pool.address,
              amountIn,
              from: from.address,
              to: to.address,
              amountInPrevious: e.amountInPrevious,
              amountOutPrevious: e.amountOutPrevious,
              reserve0: e.pool.getReserve0().toString(),
              reserve1: e.pool.getReserve1().toString(),
            })
            e.bestEdgeIncome = -1
            skip = true
          },
        )

        if (skip) return

        const newGasSpent = (closestVert as Vertice).gasSpent + gas
        const price = v2.price / finish.price
        const gasPrice = v2.gasPrice * price
        const newTotal = newIncome * price - newGasSpent * gasPrice

        invariant(e.bestEdgeIncome === 0, 'Error 373')
        e.bestEdgeIncome = newIncome * price
        e.spentGasNew = e.spentGas + gas

        if (!v2.bestSource) nextVertList.push(v2)
        if (!v2.bestSource || newTotal > v2.bestTotal) {
          DEBUG(() => {
            const st = closestVert?.token === from ? '*' : ''
            const fn = v2?.token === to ? '*' : ''
            debug_info += `${st}${closestVert?.token.name}->${v2.token.name}${fn} ${v2.bestIncome} -> ${newIncome}\n`
          })
          v2.bestIncome = newIncome
          v2.gasSpent = newGasSpent
          v2.bestTotal = newTotal
          v2.bestSource = e
        }
      })
      processedVert.add(closestVert)
    }
  }

  findBestPathExactOut(
    from: RToken,
    to: RToken,
    amountOut: number,
  ):
    | {
        path: Edge[]
        input: number
        gasSpent: number
        totalInput: number
      }
    | undefined {
    const start = this.getVert(to)
    const finish = this.getVert(from)
    if (!start || !finish) return undefined

    this.edges.forEach((e) => {
      e.bestEdgeIncome = 0
      e.spentGasNew = 0
    })
    this.vertices.forEach((v) => {
      v.bestIncome = 0
      v.gasSpent = 0
      v.bestTotal = 0
      v.bestSource = undefined
      v.checkLine = -1
    })
    start.bestIncome = amountOut
    start.bestTotal = amountOut
    const processedVert = new Set<Vertice>()
    const nextVertList = [start] // TODO: Use sorted Set!

    let debug_info = ''
    let checkLine = 0
    for (;;) {
      let closestVert: Vertice | undefined
      let closestTotal: number | undefined
      let closestPosition = 0
      nextVertList.forEach((v, i) => {
        if (closestTotal === undefined || v.bestTotal < closestTotal) {
          closestTotal = v.bestTotal
          closestVert = v
          closestPosition = i
        }
      })

      if (!closestVert) return undefined

      closestVert.checkLine = checkLine++

      if (closestVert === finish) {
        const bestPath: Edge[] = []
        for (
          let v: Vertice | undefined = finish;
          v?.bestSource;
          v = v.getNeibour(v.bestSource)
        ) {
          bestPath.push(v.bestSource)
        }
        DEBUG(() => logger.info(debug_info))
        return {
          path: bestPath,
          input: finish.bestIncome,
          gasSpent: finish.gasSpent,
          totalInput: finish.bestTotal,
        }
      }
      nextVertList.splice(closestPosition, 1)

      closestVert.edges.forEach((e) => {
        const v2 = closestVert === e.vert0 ? e.vert1 : e.vert0
        if (processedVert.has(v2)) return
        let newIncome: number
        let gas
        try {
          const { inp, gasSpent } = e.calcInput(
            closestVert as Vertice,
            (closestVert as Vertice).bestIncome,
          )
          if (!Number.isFinite(inp) || !Number.isFinite(gasSpent))
            // Math errors protection
            return
          if (inp < 0) return // No enouph liquidity in the pool
          newIncome = inp
          gas = gasSpent
        } catch (_e) {
          // Any arithmetic error or out-of-liquidity
          return
        }
        const newGasSpent = (closestVert as Vertice).gasSpent + gas
        const price = v2.price / finish.price
        const gasPrice = v2.gasPrice * price
        const newTotal = newIncome * price + newGasSpent * gasPrice

        invariant(e.bestEdgeIncome === 0, 'Error 373')
        e.bestEdgeIncome = newIncome * price
        e.spentGasNew = e.spentGas + gas

        if (!v2.bestSource) nextVertList.push(v2)
        if (!v2.bestSource || newTotal < v2.bestTotal) {
          DEBUG(() => {
            const st = v2?.token === from ? '*' : ''
            const fn = closestVert?.token === to ? '*' : ''
            debug_info += `${st}${closestVert?.token.name}<-${v2.token.name}${fn} ${v2.bestIncome} -> ${newIncome}\n`
          })
          v2.bestIncome = newIncome
          v2.gasSpent = newGasSpent
          v2.bestTotal = newTotal
          v2.bestSource = e
        }
      })
      processedVert.add(closestVert)
    }
  }

  addPath(from: Vertice | undefined, to: Vertice | undefined, path: Edge[]) {
    let _from = from
    path.forEach((e) => {
      if (_from) {
        // Temporary try-catch for debugging during production
        try {
          e.applySwap(_from)
        } catch (_e) {
          logger.error('Apply Swap Error', _e)
          throw _e
        }
        _from = _from.getNeibour(e)
      } else {
        logger.error('Unexpected 315')
      }
    })

    ASSERT(() => {
      const res = this.vertices.every((v) => {
        let total = 0
        let totalModule = 0
        v.edges.forEach((e) => {
          if (e.vert0 === v) {
            if (e.direction) {
              total -= e.amountInPrevious
            } else {
              total += e.amountInPrevious
            }
            totalModule += e.amountInPrevious
          } else {
            if (e.direction) {
              total += e.amountOutPrevious
            } else {
              total -= e.amountOutPrevious
            }
            totalModule += e.amountOutPrevious
          }
        })
        if (v === from) return total <= 0
        if (v === to) return total >= 0
        if (totalModule === 0) return total === 0
        return Math.abs(total / totalModule) < 1e10
      })
      return res
    }, 'Error 290')
  }

  getPrimaryPriceForPath(from: Vertice, path: Edge[]): number {
    let p = 1
    let prevToken = from
    path.forEach((edge) => {
      const direction = edge.vert0 === prevToken
      const edgePrice = edge.pool.calcCurrentPriceWithoutFee(direction)
      p *= edgePrice
      prevToken = prevToken.getNeibour(edge) as Vertice
    })
    return p
  }

  calcTotalGasUsed(
    from: RToken,
    to: RToken,
  ): { totalGasUsed: number; edgeCount: number } {
    const baseCost = getBaseGasCost(from.address, to.address)
    const edgesUsed = this.vertices.flatMap((v) => v.getOutputEdges())
    return {
      totalGasUsed: baseCost + _.sum(edgesUsed.map((e) => e.spentGas)),
      edgeCount: edgesUsed.length,
    }
  }

  findBestRouteExactIn(
    from: RToken,
    to: RToken,
    amountIn: bigint | number,
    mode: number | number[],
    routerConfig: RouterConfig,
  ): MultiRoute {
    let amountInBI: bigint
    if (typeof amountIn === 'bigint') {
      amountInBI = amountIn
      amountIn = Number(amountIn)
    } else {
      amountInBI = getBigInt(amountIn)
    }

    let routeValues: number[] = []
    if (Array.isArray(mode)) {
      const sum = mode.reduce((a, b) => a + b, 0)
      routeValues = mode.map((e) => e / sum)
    } else {
      for (let i = 0; i < mode; ++i) routeValues.push(1 / mode)
    }

    this.edges.forEach((e) => {
      e.amountInPrevious = 0
      e.amountOutPrevious = 0
      e.direction = true
      e.pool.cleanTmpData()
    })
    let output = 0
    let gasSpentInit = getBaseGasCost(from.address, to.address)
    let totalOutput = 0
    let totalrouted = 0
    let primaryPrice
    let step
    for (step = 0; step < routeValues.length; ++step) {
      const routeValue = routeValues[step] as number
      const p = this.findBestPathExactIn(from, to, amountIn * routeValue)
      if (!p) {
        break
      } else {
        output += p.output
        gasSpentInit += p.gasSpent
        totalOutput += p.totalOutput
        this.addPath(this.getVert(from), this.getVert(to), p.path)
        totalrouted += routeValue
      }
    }
    if (step === 0 || output === 0) return NoWayMultiRoute(from, to)

    let status: RouteStatus = step < routeValues.length ? 'Partial' : 'Success'

    let edgesRemoved = this.removeEdgesWithLowFlow(0.001)
    edgesRemoved += this.removeEdgesExceedingGas(from, to, routerConfig)

    const fromVert = this.getVert(from)
    const toVert = this.getVert(to)
    invariant(fromVert && toVert, 'Invalid vertices')

    this.edges.forEach((e) => {
      e.pool.cleanTmpData()
    })
    const { legs, gasSpent } = this.getRouteLegs(fromVert, toVert, edgesRemoved)
    // this.edges.forEach((e) => e.pool.cleanTmpData())
    invariant(gasSpent <= gasSpentInit, 'Internal Error 491')

    //if (topologyWasChanged || removedEdgesNumber > 0) {
    // const initialOutput = output
    // const assumeZero = legs.some(l => l.assumedAmountOut < 1)
    // if (Math.abs(output - 17947093338.87304) < 1e-3) {
    //   debugger
    // }
    output = this.updateLegsAmountOut(legs, amountIn * totalrouted)
    // const diff = (output - initialOutput)/initialOutput
    // if (Math.abs(diff) > 1e-4 && !assumeZero) logger.info(`        Output recalc: ${diff} ${initialOutput}=>${output}`)
    totalOutput = output - toVert.gasPrice * gasSpent
    if (output === 0) {
      status = 'NoWay'
      totalOutput = 0
    }
    //}

    let swapPrice
    let priceImpact
    try {
      swapPrice = output / amountIn / totalrouted
      const priceTo = this.getVert(to)?.price
      const priceFrom = this.getVert(from)?.price
      primaryPrice = priceTo && priceFrom ? priceFrom / priceTo : undefined
      priceImpact =
        primaryPrice !== undefined ? 1 - swapPrice / primaryPrice : 0 // TO-DO find fix for this
    } catch (_e) {
      /* skip division by 0 errors*/
    }

    return {
      status,
      fromToken: from,
      toToken: to,
      primaryPrice,
      swapPrice,
      priceImpact,
      amountIn: amountIn * totalrouted,
      amountInBI:
        status === 'Success' ? amountInBI : getBigInt(amountIn * totalrouted),
      amountOut: output,
      amountOutBI: getBigInt(output),
      legs,
      gasSpent: this.calculateGasMarginWithTokens(legs, gasSpent, routerConfig),
      totalAmountOut: totalOutput,
      totalAmountOutBI: getBigInt(totalOutput),
      flow: Array.isArray(mode) ? (mode[0] ?? -1) : mode,
    }
  }

  calculateGasMarginWithTokens(
    legs: RouteLeg[],
    gasSpent: number,
    routerConfig: RouterConfig,
  ) {
    const gasMargin = calculateGasMargin(gasSpent, routerConfig)
    if (routerConfig.gasMarginExceptions === undefined) return gasMargin

    const tokens = new AddressSet(
      legs.flatMap((leg) => [leg.tokenFrom.address, leg.tokenTo.address]),
    )
    const hasExceptionTokens =
      tokens.intersection(routerConfig.gasMarginExceptions.tokens).size > 0
    // Apply additional margin if exception token
    if (hasExceptionTokens)
      return calculateGasMargin(
        gasMargin,
        routerConfig,
        routerConfig.gasMarginExceptions.margin,
      )

    return gasMargin
  }

  findBestRouteExactOut(
    from: RToken,
    to: RToken,
    amountOut: number,
    mode: number | number[],
    routerConfig: RouterConfig,
  ): MultiRoute {
    let routeValues: number[] = []
    if (Array.isArray(mode)) {
      const sum = mode.reduce((a, b) => a + b, 0)
      routeValues = mode.map((e) => e / sum)
    } else {
      for (let i = 0; i < mode; ++i) routeValues.push(1 / mode)
    }

    this.edges.forEach((e) => {
      e.amountInPrevious = 0
      e.amountOutPrevious = 0
      e.direction = true
    })
    let input = 0
    let gasSpentInit = getBaseGasCost(from.address, to.address)
    //let totalInput = 0
    let totalrouted = 0
    let primaryPrice
    let step
    for (step = 0; step < routeValues.length; ++step) {
      const routeValue = routeValues[step] as number
      const p = this.findBestPathExactOut(from, to, amountOut * routeValue)
      if (!p) {
        break
      } else {
        input += p.input
        gasSpentInit += p.gasSpent
        //totalInput += p.totalInput
        this.addPath(this.getVert(from), this.getVert(to), p.path)
        totalrouted += routeValue
        // if (step === 0) {
        //   primaryPrice = this.getPrimaryPriceForPath(this.getVert(from) as Vertice, p.path)
        // }
      }
    }
    if (step === 0) return NoWayMultiRoute(from, to)
    const status: RouteStatus =
      step < routeValues.length ? 'Partial' : 'Success'

    const removedEdgesNumber = this.removeEdgesWithLowFlow(0.001)

    const fromVert = this.getVert(from) as Vertice
    const toVert = this.getVert(to) as Vertice
    const { legs, gasSpent, topologyWasChanged } = this.getRouteLegs(
      fromVert,
      toVert,
      removedEdgesNumber,
    )
    invariant(gasSpent <= gasSpentInit, 'Internal Error 491')

    if (topologyWasChanged || removedEdgesNumber > 0) {
      input = this.calcLegsAmountIn(legs, amountOut)
    }

    let swapPrice
    let priceImpact
    try {
      swapPrice = amountOut / input
      const priceTo = this.getVert(to)?.price
      const priceFrom = this.getVert(from)?.price
      primaryPrice = priceTo && priceFrom ? priceFrom / priceTo : undefined
      priceImpact =
        primaryPrice !== undefined ? 1 - swapPrice / primaryPrice : 0 // TO-DO find fix for this
    } catch (_e) {
      /* skip division by 0 errors*/
    }
    return {
      status,
      fromToken: from,
      toToken: to,
      primaryPrice,
      swapPrice,
      priceImpact,
      amountIn: input,
      amountInBI: getBigInt(input),
      amountOut: amountOut * totalrouted,
      amountOutBI: getBigInt(amountOut * totalrouted),
      legs,
      gasSpent: calculateGasMargin(gasSpent, routerConfig),
      totalAmountOut: amountOut - gasSpent * toVert.gasPrice, // TODO: should be totalAmountIn instead !!!!
      totalAmountOutBI: getBigInt(amountOut - gasSpent * toVert.gasPrice), // TODO: should be totalAmountInBI instead !!!!
      flow: Array.isArray(mode) ? (mode[0] ?? -1) : mode,
    }
  }

  getRouteLegs(
    from: Vertice,
    to: Vertice,
    // Temp
    edgesRemoved: number,
  ): {
    legs: RouteLeg[]
    gasSpent: number
    topologyWasChanged: boolean
  } {
    const { vertices, topologyWasChanged } = this.cleanTopology(from, to)
    const legs: RouteLeg[] = []
    let gasSpent = getBaseGasCost(from.token.address, to.token.address)
    vertices.forEach((n) => {
      const outEdges = n.getOutputEdges().map((e) => {
        const from = this.edgeFrom(e)
        return from ? [e, from.vert, from.amount] : [e]
      })

      let outAmount = outEdges.reduce((a, b) => a + (b[2] as number), 0)
      if (outAmount <= 0) return

      const total = outAmount

      // IMPORTANT: Casting to Number to avoid compiler bug which for some reason
      // keeps reference to outAmount which is mutated later
      // const total = Number(outAmount)
      // const totalTest = outAmount

      outEdges.forEach((e, i) => {
        const p = e[2] as number
        const quantity = i + 1 === outEdges.length ? 1 : p / outAmount
        const edge = e[0] as Edge
        legs.push({
          poolAddress: edge.pool.address,
          uniqueId: edge.pool.uniqueID(),
          poolType: edge.pool.poolType(),
          poolFee: edge.pool.fee,
          tokenFrom: n.token,
          tokenTo: (n.getNeibour(edge) as Vertice).token,
          assumedAmountIn: edge.direction
            ? edge.amountInPrevious
            : edge.amountOutPrevious,
          assumedAmountOut: edge.direction
            ? edge.amountOutPrevious
            : edge.amountInPrevious,
          swapPortion: quantity,
          absolutePortion: p / total,
        })
        try {
          gasSpent += edge.pool.calcOutByIn(
            edge.direction ? edge.amountInPrevious : edge.amountOutPrevious,
            edge.direction,
          ).gasSpent
        } catch (e) {
          logger.error('Error getRouteLegs', e, {
            topologyWasChanged,
            verticesAffected: vertices.map((v) => v.token.symbol),
            edgesRemoved,
          })
          throw e
        }
        // logger.info('before amountOut mutation', { total, outAmount })
        outAmount -= p
        // logger.info('after amountOut mutation', { total, outAmount })
      })
      // logger.info('AFTER', { outAmount, total, totalTest }, outAmount / total)
      invariant(outAmount / total < 1e-12, 'Error 281')
    })
    return { legs, gasSpent, topologyWasChanged }
  }

  edgeFrom(e: Edge): { vert: Vertice; amount: number } | undefined {
    if (e.amountInPrevious === 0) return undefined
    return e.direction
      ? { vert: e.vert0, amount: e.amountInPrevious }
      : { vert: e.vert1, amount: e.amountOutPrevious }
  }

  edgeTo(e: Edge): { vert: Vertice; amount: number } | undefined {
    if (e.amountInPrevious === 0) return undefined
    return e.direction
      ? { vert: e.vert0, amount: e.amountInPrevious }
      : { vert: e.vert1, amount: e.amountOutPrevious }
  }

  // Removes all edges that have lesser than minFraction portion of vertex output liquidity
  // Such edges can appear as an accumulation of forward and backward streams
  // They spend more gas than provide slippage reduction
  // They confuse users
  // Also, route processor can fail trying to process them
  removeEdgesWithLowFlow(minFraction: number): number {
    const weakEdgeList = this.vertices.flatMap((v) => {
      const outEdges = v.getOutputEdges()
      if (outEdges.length <= 1) return []

      const amounts = outEdges.map((e) => {
        const data = this.edgeFrom(e)
        invariant(data, 'Tines: Internal Error 1123')
        return data.amount
      })

      const totalOut = _.sum(amounts)

      const weakEdges = _.zip(outEdges, amounts)
        .filter(([, amount]) => amount / totalOut < minFraction)
        .map(([e]) => e)

      return weakEdges
    })

    const removedEdgesCount = _.sum(
      weakEdgeList.map((e) => {
        // Applying stateful operations
        e.canBeUsed = false
        const toVert = e.toVertice()
        invariant(toVert, 'Removing edges with low flow toVert not found')
        const removedOrphanEdges = this.removeOrphanEdges(toVert)

        // Extra one is because we are removing the edge itself
        return 1 + removedOrphanEdges
      }),
    )

    return removedEdgesCount
  }

  findSmallestForkEdge(): { edge: Edge; proportion: number } | null {
    return _.min(
      this.vertices.flatMap((v) => {
        const outEdges = v.getOutputEdges()
        if (outEdges.length <= 1) return []

        const amounts = outEdges.map((e) => {
          const data = this.edgeFrom(e)
          invariant(data, 'Tines: Internal Error 1123')
          return data.amount
        })
        const totalOut = _.sum(amounts)

        return _.zip(outEdges, amounts).map(([edge, amount]) => ({
          edge,
          proportion: amount / totalOut,
        }))
      }),
      ({ proportion }) => proportion,
    )
  }

  removeEdgesExceedingGas(
    from: RToken,
    to: RToken,
    routerConfig: RouterConfig,
  ): number {
    if (routerConfig.gasLimit === undefined) return 0

    let removedEdges = 0
    let { totalGasUsed } = this.calcTotalGasUsed(from, to)
    logger.debug('[GAS_REMOVAL] Gas before removing excess', {
      totalGasUsed,
      routerConfig,
    })

    // Keep on removing edges until we have enough gas
    while (totalGasUsed > routerConfig.gasLimit.beforeMargin) {
      const smallestForkEdge = this.findSmallestForkEdge()
      // Means no more forks to remove
      if (!smallestForkEdge) break

      const { edge: smallestEdge } = smallestForkEdge

      smallestEdge.canBeUsed = false
      const toVert = smallestEdge.toVertice()
      invariant(toVert, 'Removing edges with exceeding gas toVert not found')
      removedEdges += 1 + this.removeOrphanEdges(toVert)

      const gasInfo = this.calcTotalGasUsed(from, to)
      totalGasUsed = gasInfo.totalGasUsed
      logger.debug(`[GAS_REMOVAL] Gas after removing edge ${totalGasUsed}`)
    }

    return removedEdges
  }

  /**
   * BFS Removing all edges that are no longer have incoming edges
   * @param startVert - where bfs begins
   * @returns number of edges removed
   */
  removeOrphanEdges(startVert: Vertice): number {
    let removedEdges = 0
    const verticesToTraverse = [startVert]

    do {
      const vert = verticesToTraverse.shift()
      invariant(vert !== undefined, 'Internal Error: vertice not found')

      const inputEdges = vert.getInputEdges()

      if (inputEdges.length > 0)
        // There is more ways into this node so fine to continue
        continue

      // otherwise it means the only way to reach this vert has been broken
      const outputEdges = vert.getOutputEdges()
      for (const edge of outputEdges) {
        edge.canBeUsed = false
        removedEdges++
        const toVert = vert.getNeibour(edge)
        verticesToTraverse.push(toVert)
      }
    } while (verticesToTraverse.length > 0)
    return removedEdges
  }

  // returns route output
  updateLegsAmountOut(legs: RouteLeg[], amountIn: number): number {
    if (legs.length === 0) return 0
    const amounts = new Map<string, number>()
    amounts.set((legs[0] as RouteLeg).tokenFrom.tokenId as string, amountIn)
    legs.forEach((l) => {
      const vert = this.getVert(l.tokenFrom)
      invariant(vert !== undefined, 'Internal Error 570')
      const edge = (vert as Vertice).edges.find(
        (e) => e.pool.uniqueID() === l.uniqueId,
      )
      invariant(edge !== undefined, 'Internel Error 569')
      const pool = (edge as Edge).pool
      const direction = vert === (edge as Edge).vert0

      const inputTotal = amounts.get(l.tokenFrom.tokenId as string)
      invariant(inputTotal !== undefined, 'Internal Error 564')
      const routerPortion =
        Math.round(l.swapPortion * ROUTER_DISTRIBUTION_PORTION) /
        ROUTER_DISTRIBUTION_PORTION
      const input = Math.floor((inputTotal as number) * routerPortion)
      amounts.set(l.tokenFrom.tokenId as string, (inputTotal as number) - input)
      const output = pool.calcOutByInReal(input, direction)

      const vertNext = (vert as Vertice).getNeibour(edge)
      const prevAmount = amounts.get(vertNext.token.tokenId as string)
      amounts.set(vertNext.token.tokenId as string, (prevAmount || 0) + output)

      l.assumedAmountIn = input
      l.assumedAmountOut = output
    })
    return (
      amounts.get(
        (legs[legs.length - 1] as RouteLeg).tokenTo.tokenId as string,
      ) || 0
    )
  }

  // TODO: make full test coverage!
  calcLegsAmountIn(legs: RouteLeg[], amountOut: number) {
    const totalOutputAssumed = new Map<string, number>()
    legs.forEach((l) => {
      const prevValue =
        totalOutputAssumed.get(l.tokenFrom.tokenId as string) || 0
      totalOutputAssumed.set(
        l.tokenFrom.tokenId as string,
        prevValue + l.assumedAmountOut,
      )
    })

    const amounts = new Map<string, number>()
    amounts.set(
      (legs[legs.length - 1] as RouteLeg).tokenTo.tokenId as string,
      amountOut,
    )
    for (let i = legs.length - 1; i >= 0; --i) {
      const l = legs[i] as RouteLeg
      const vert = this.getVert(l.tokenTo)
      invariant(vert !== undefined, 'Internal Error 884')
      const edge = (vert as Vertice).edges.find(
        (e) => e.pool.uniqueID() === l.uniqueId,
      )
      invariant(edge !== undefined, 'Internel Error 888')
      const pool = (edge as Edge).pool
      const direction = vert === (edge as Edge).vert1

      const outputTotal = amounts.get(l.tokenTo.tokenId as string)
      invariant(outputTotal !== undefined, 'Internal Error 893')
      const totalAssumed = totalOutputAssumed.get(l.tokenFrom.tokenId as string)
      invariant(totalAssumed !== undefined, 'Internal Error 903')
      const output =
        ((outputTotal as number) * l.assumedAmountOut) /
        (totalAssumed as number)
      const input = pool.calcInByOut(output, direction).inp

      const vertNext = (vert as Vertice).getNeibour(edge) as Vertice
      const prevAmount = amounts.get(vertNext.token.tokenId as string)
      amounts.set(vertNext.token.tokenId as string, (prevAmount || 0) + input)
    }
    return amounts.get((legs[0] as RouteLeg).tokenFrom.tokenId as string) || 0
  }

  // removes all cycles if there are any, then removes all dead end could appear after cycle removing
  // Returns clean result topologically sorted
  cleanTopology(
    from: Vertice,
    to: Vertice,
  ): { vertices: Vertice[]; topologyWasChanged: boolean } {
    let topologyWasChanged = false
    let result = this.topologySort(from, to)
    if (result.status !== 2) {
      topologyWasChanged = true
      // it can be 3, because we make this.removeEdgesWithLowFlow(0.005) before
      // invariant(result.status === 0, 'Internal Error 554')
      while (result.status === 0) {
        this.removeWeakestEdge(result.vertices)
        result = this.topologySort(from, to)
      }
      if (result.status === 3) {
        this.removeDeadEnds(result.vertices)
        result = this.topologySort(from, to)
      }
      if (result.status !== 2) {
        logger.error(
          'Internal Error 563-2',
          new Error('Internal Error 563-2'),
          {
            from: from.token.symbol,
            to: to.token.symbol,
            result: result.status,
            topologyWasChanged,
          },
        )
        throw new Error('Internal Error 563')
      }
      if (result.status !== 2) return { vertices: [], topologyWasChanged }
    }
    return { vertices: result.vertices, topologyWasChanged }
  }

  removeDeadEnds(verts: Vertice[]) {
    verts.forEach((v) => {
      v.getInputEdges().forEach((e) => {
        e.canBeUsed = false
      })
    })
  }

  removeWeakestEdge(verts: Vertice[]) {
    let minVert: Vertice | undefined
    let minVertNext: Vertice
    let minOutput = Number.MAX_VALUE
    verts.forEach((v1, i) => {
      const v2 = i === 0 ? verts[verts.length - 1] : verts[i - 1]
      let out = 0
      v1.getOutputEdges().forEach((e) => {
        if (v1.getNeibour(e) !== v2) return
        out += e.direction ? e.amountOutPrevious : e.amountInPrevious
      })
      if (out < minOutput) {
        minVert = v1
        minVertNext = v2 as Vertice
        minOutput = out
      }
    })

    if (minVert !== undefined)
      (minVert as Vertice).getOutputEdges().forEach((e) => {
        if ((minVert as Vertice).getNeibour(e) !== minVertNext) return
        e.canBeUsed = false
      })
  }

  // topological sort
  // if there is a cycle - returns [0, <List of envolved vertices in the cycle>]
  // if there are no cycles but deadends- returns [3, <List of all envolved deadend vertices>]
  // if there are no cycles or deadends- returns [2, <List of all envolved vertices topologically sorted>]
  topologySort(
    from: Vertice,
    to: Vertice,
  ): { status: number; vertices: Vertice[] } {
    // undefined or 0 - not processed, 1 - in process, 2 - finished, 3 - dedend
    const vertState = new Map<Vertice, number>()
    const vertsFinished: Vertice[] = []
    const foundCycle: Vertice[] = []
    const foundDeadEndVerts: Vertice[] = []

    // 0 - cycle was found and created, return
    // 1 - during cycle creating
    // 2 - vertex is processed ok
    // 3 - dead end vertex
    function topSortRecursive(current: Vertice): number {
      const state = vertState.get(current)
      if (state === 2 || state === 3) return state
      if (state === 1) {
        invariant(foundCycle.length === 0, 'Internal Error 566')
        foundCycle.push(current)
        return 1
      }
      vertState.set(current, 1)

      let successors2Exist = false
      for (const e of current.getOutputEdges()) {
        const res = topSortRecursive(current.getNeibour(e))
        if (res === 0) return 0
        if (res === 1) {
          if (foundCycle[0] === current) return 0
          else {
            foundCycle.push(current)
            return 1
          }
        }
        if (res === 2) successors2Exist = true // Ok successors
      }
      if (successors2Exist) {
        invariant(current !== to, 'Internal Error 589')
        vertsFinished.push(current)
        vertState.set(current, 2)
        return 2
      } else {
        if (current !== to) {
          foundDeadEndVerts.push(current)
          vertState.set(current, 3)
          return 3
        }
        vertsFinished.push(current)
        vertState.set(current, 2)
        return 2
      }
    }

    const res = topSortRecursive(from)
    if (res === 0) return { status: 0, vertices: foundCycle }
    if (foundDeadEndVerts.length)
      return { status: 3, vertices: foundDeadEndVerts }
    ASSERT(() => {
      if (vertsFinished[0] !== to) return false
      if (vertsFinished[vertsFinished.length - 1] !== from) return false
      return true
    }, 'Internal Error 614')
    if (res === 2) return { status: 2, vertices: vertsFinished.reverse() }
    invariant(true, 'Internal Error 612')
    return { status: 1, vertices: [] }
  }

  printGraph() {
    const formatAddress = (address: string) =>
      `${address.slice(0, 6)}...${address.slice(-4)}`

    // Print overall statistics
    // biome-ignore lint/suspicious/noConsole: debug only
    console.log('\n=== Graph Statistics ===')
    // biome-ignore lint/suspicious/noConsole: debug only
    console.table({
      'Total Tokens': this.vertices.length,
      'Total Pools': this.edges.length,
    })

    // For each vertex, create a table of its edges
    this.vertices.forEach((vertex) => {
      // biome-ignore lint/suspicious/noConsole: debug long
      console.log(
        `\n=== Token: ${vertex.token.symbol} (${formatAddress(vertex.token.address)}) ===`,
      )

      if (vertex.edges.length === 0) {
        // biome-ignore lint/suspicious/noConsole: debug only
        console.log('No connections')
        return
      }

      // Create table data for edges
      const edgesData = vertex.edges.map((edge) => ({
        From: edge.vert0.token.symbol,
        To: edge.vert1.token.symbol,
        'Pool Address': edge.pool.address,
        'Pool Type': edge.pool.poolType(),
      }))

      // biome-ignore lint/suspicious/noConsole: debug only
      console.table(edgesData)
    })
  }

  getPriceReasoning(
    from: RToken,
    price: number,
    token: Address,
    minLiquidity = 0,
  ): string[] {
    type PricingStepInfo = {
      parent: PricingStepInfo | undefined
      vert: Vertice
      price: number
      poolPrice: number
      liquidity: number
      edge: Edge | undefined
    }

    const processedVert = new Set<Vertice>()
    const vertToPricingInfo = new Map<Vertice | undefined, PricingStepInfo>()
    type ValuedEdge = [number, Edge]
    let nextEdges: ValuedEdge[] = []

    function addVertice(
      parent: Vertice | undefined,
      v: Vertice,
      price: number,
      poolPrice: number,
      liquidity: number,
      edge: Edge | undefined,
    ) {
      const newEdges = v.edges
        .filter((e) => !processedVert.has(v.getNeibour(e) as Vertice))
        .map((e) => {
          const liquidity = price * Number(e.reserve(v))
          return [liquidity, e] as ValuedEdge
        })
        .filter(
          ([liquidity, e]) =>
            liquidity > minLiquidity || e.pool.alwaysAppropriateForPricing(),
        )
      nextEdges = fastArrayMerge(nextEdges, newEdges)
      processedVert.add(v)
      vertToPricingInfo.set(v, {
        parent: vertToPricingInfo.get(parent),
        vert: v,
        price,
        poolPrice,
        liquidity,
        edge,
      })
    }

    setTokenId(from)
    addVertice(
      undefined,
      this.tokens.get(from.tokenId as string) as Vertice,
      price / 10 ** from.decimals,
      1,
      0,
      undefined,
    )
    while (nextEdges.length > 0) {
      const [liquidity, bestEdge] = nextEdges.pop() as ValuedEdge
      const [vFrom, vTo] = processedVert.has(bestEdge.vert1)
        ? [bestEdge.vert1, bestEdge.vert0]
        : [bestEdge.vert0, bestEdge.vert1]
      if (processedVert.has(vTo)) continue
      const p = bestEdge.pool.calcCurrentPriceWithoutFee(
        vFrom === bestEdge.vert1,
      )
      const pPrice = vertToPricingInfo.get(vFrom)?.price as number
      addVertice(vFrom, vTo, pPrice * p, p, liquidity, bestEdge)
      if (vTo.token.address === token) {
        const lines: string[] = []
        let t = vertToPricingInfo.get(vTo)
        while (t !== undefined) {
          const dec = t.vert.token.decimals
          const parentDecExp = t.parent?.vert.token.decimals ?? dec
          lines.push(
            `Token ${t.vert.token.symbol} (${t.vert.token.address}) price is ${
              t.price * 10 ** dec
            }$`,
          )
          if (t.edge !== undefined) {
            lines.push(
              `Pool ${t.edge.pool.address} liquidity ${Math.round(
                t.liquidity,
              )}$ price ${(t.poolPrice / 10 ** parentDecExp) * 10 ** dec}`,
            )
          }
          t = t.parent
        }
        return lines.reverse()
      }
    }

    return ['Token is not priced']
  }
}
