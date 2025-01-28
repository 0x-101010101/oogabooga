import { logger } from '@oogabooga/core/logger'
import { PoolEdge, TokenVert } from 'sushi'
import type { RPool } from 'sushi/tines'
import type { Address } from 'viem'
import { MIN_VALUABLE_PRICE_CHANGE } from './config/constants'

export const makePricesRecalcForPool = (
  oldPoolPrice: number,
  newPoolPrice: number,
  sensability = MIN_VALUABLE_PRICE_CHANGE,
): boolean => {
  if (oldPoolPrice === 0) return newPoolPrice !== 0
  const diff = newPoolPrice / oldPoolPrice
  return diff > sensability || diff < 1 / sensability
}

export function makePoolTokenGraph(
  pools: RPool[],
  baseTokens: Address[],
): (TokenVert | undefined)[] {
  const tokens: Map<Address, TokenVert> = new Map()
  const poolsDeduplication = new Set<string>()

  pools.forEach((p) => {
    const poolId = p.address.toLowerCase()
    if (poolsDeduplication.has(poolId)) return
    poolsDeduplication.add(poolId)

    // TokenVert for p.token0 finding or creation
    const addr0 = p.token0.address as Address
    let v0 = tokens.get(addr0)
    if (v0 === undefined) {
      v0 = new TokenVert(p.token0)
      tokens.set(addr0, v0)
    }

    // TokenVert for p.token1 finding or creation
    const addr1 = p.token1.address as Address
    let v1 = tokens.get(addr1)
    if (v1 === undefined) {
      v1 = new TokenVert(p.token1)
      tokens.set(addr1, v1)
    }

    const edge = new PoolEdge(p, v0, v1)
    v0.pools.push(edge)
    v1.pools.push(edge)
  })

  return baseTokens.map((t) => tokens.get(t))
}

export function comparePrices(
  errMsg: string,
  prices0: Record<string, number>,
  prices0Length: number,
  prices1: Record<string, number>,
  precision = 1e-10,
) {
  const tokens0 = Object.keys(prices0)
  checkEqual(tokens0.length, prices0Length, errMsg, 'pricesSize is incorrect')
  tokens0.forEach((t) => {
    const price0 = prices0?.[t] as number
    const price1 = prices1?.[t]
    if (
      price1 === undefined ||
      (price0 === 0 && price1 !== 0) ||
      Math.abs(price1 / price0 - 1) > precision
    )
      logger.error(`${errMsg}: token ${t} wrong prices: ${price0} != ${price1}`)
  })
  Object.keys(prices1).forEach((t) => {
    if (prices0[t] === undefined) {
      logger.error(
        `${errMsg}: token ${t} wrong prices: ${prices0[t]} != ${prices1[t]}`,
      )
    }
  })
}

export function compareCommonPrices(
  errMsg: string,
  prices0: Record<string, number>,
  prices1: Record<string, number>,
  precision = 1e-10,
): number {
  const tokens0 = Object.keys(prices0)
  let quantity = 0
  tokens0.forEach((t) => {
    if (prices1[t] === undefined) return
    ++quantity
    const price0 = prices0?.[t] as number
    const price1 = prices1?.[t] as number
    if (
      (price0 === 0 && price1 !== 0) ||
      Math.abs(price1 / price0 - 1) > precision
    )
      logger.error(`${errMsg}: token ${t} wrong prices: ${price0} != ${price1}`)
  })
  return quantity
}

export function checkEqual<T>(v0: T, v1: T, ...errMsg: string[]) {
  if (v0 !== v1) logger.error(`${errMsg.join(': ')}: ${v0} != ${v1}`)
}

export function checkNotEqual<T>(v0: T, v1: T, ...errMsg: string[]) {
  if (v0 === v1) logger.error(`${errMsg.join(': ')}: ${v0} != ${v1}`)
}

export const chunks = <T>(array: T[], chunkSize: number): T[][] => {
  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize))
  }
  return chunks
}

export const formatPrice = (
  price: number,
  precision = 28,
  scale = 12,
): string => {
  if (Number.isNaN(price) || !Number.isFinite(price)) {
    throw new Error('Invalid number')
  }
  const roundedPrice = price.toFixed(scale)
  const [integerPart, _] = roundedPrice.split('.')

  if (integerPart.length > precision - scale) {
    throw new Error(`Number exceeds the maximum precision of ${precision}`)
  }

  return roundedPrice
}
