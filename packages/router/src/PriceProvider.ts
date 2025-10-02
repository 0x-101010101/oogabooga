import { toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {
  type ExtractorSupportedChainId,
  type RouterConfig,
  STABLES,
} from '@oogabooga/graph/config'
import { WNATIVE } from '@oogabooga/graph/currency'
import { BalancerV2Error } from '@oogabooga/graph/error'
import {
  calcTokenAddressPrices,
  type RPool,
  type RToken,
} from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import { type Address, isAddressEqual } from 'viem'
import type { IExtractorClient } from './ExtractorClient'

export const Currency = {
  USD: 'USD',
  NATIVE: 'NATIVE',
} as const

export type Currency = (typeof Currency)[keyof typeof Currency]

export type PriceRouterResponse = {
  [address: Address]: number
}

export class PriceProvider {
  private extractorClient?: IExtractorClient
  chainId?: ExtractorSupportedChainId
  priceUpdateInterval = 6 // SECONDS
  prices: Record<Currency, PriceRouterResponse> = {
    [Currency.USD]: {},
    [Currency.NATIVE]: {},
  }
  isProd?: boolean
  hasPrice = (input: number | undefined): input is number => input !== undefined

  constructor(
    readonly routerConfig: RouterConfig,
    isProd?: boolean,
  ) {
    this.isProd = isProd
  }

  setExtractorClient(
    client: IExtractorClient & { chainId: ExtractorSupportedChainId },
  ) {
    // Use Object.defineProperty to make extractorClient non-enumerable
    // This prevents circular reference issues when objects are serialized/merged
    Object.defineProperty(this, 'extractorClient', {
      value: client,
      writable: true,
      enumerable: false,
      configurable: true,
    })
    this.chainId = client.chainId
  }

  updatePriceForAllBase() {
    for (const currency in this.prices) {
      this.updatePrices(currency as Currency)
    }
  }

  updatePrices(currency: Currency) {
    if (!this.extractorClient) {
      throw new Error('ExtractorClient not set. Call setExtractorClient first.')
    }
    if (!this.chainId) {
      throw new Error('ChainId not set. Call setExtractorClient first.')
    }

    try {
      const start = performance.now()
      const pools = this.extractorClient
        .getCurrentPoolCodes()
        .map((pc) => pc.pool)
        .filter(
          (p) =>
            !this.routerConfig.blacklistPools.some((bp) =>
              isAddressEqual(bp, p.address),
            ),
        )
      this.prices[currency] = this.getPrices(this.chainId, currency, pools)
      // if (this.config?.['checkPricesIncrementalModeCorrectness'] === true) {
      //   const [diff, checked] = this.checkPrices(
      //     this.prices[currency],
      //     this.extractorClient.getPrices(),
      //     0.5,
      //   )
      //   if (diff > 1)
      //     logger.error(
      //       `${this.chainId}: Price check failed: ${diff.toFixed(
      //         1,
      //       )}% of prices differing more than 0.5%`,
      //     )
      //   logger.info(
      //     `Price check: ${checked.toFixed(
      //       1,
      //     )}% prices are common, ${diff.toFixed(
      //       1,
      //     )}% of prices differing more than 0.5%`,
      //   )
      // } else
      logger.info(
        `updatePrices(${currency}): ${pools.length} pools (${Math.round(
          performance.now() - start,
        )}ms cpu time)`,
      )
    } catch (e) {
      if (e instanceof BalancerV2Error) {
      } else {
        logger.error('updatePrices error', e)
      }
    } finally {
      setTimeout(
        () => this.updatePrices(currency),
        this.priceUpdateInterval * 1_000,
      )
    }
  }

  getPrices(
    chainId: ExtractorSupportedChainId,
    currency: Currency,
    pools: RPool[],
  ) {
    const bases =
      currency === Currency.USD
        ? (STABLES[chainId] as unknown as RToken[])
        : [WNATIVE[chainId] as RToken]

    const minimumLiquidity = currency === Currency.USD ? 1000 : 1

    const prices = this.calculateTokenPrices(bases, pools, minimumLiquidity)
    //comparePrices(prices, extractorClient?.getPrices(), [0.01, 0.001])
    return prices
  }

  calculateTokenPrices(
    bases: RToken[],
    pools: RPool[],
    minimumLiquidity: number,
  ) {
    const prices: Map<Address, Map<Address, number>> = new Map()
    const allTokens: Set<Address> = new Set()
    const bestPrices: Record<Address, number> = {}

    bases.forEach((base) => {
      const baseAddress = toLowerCaseAddress(base.address as Address)
      if (allTokens.has(baseAddress)) {
        // fast pricing using prices from the prev base. Tokensets should be the same
        try {
          const anotherBase = Array.from(prices.keys()).find(
            (b) => prices.get(b)?.get(baseAddress) !== undefined,
          )
          if (anotherBase) {
            const currentBasePrice = prices.get(anotherBase)?.get(baseAddress)

            if (currentBasePrice !== undefined && currentBasePrice > 1e-100) {
              const priceMap = prices.get(anotherBase)
              if (priceMap) {
                const currentPrices: [Address, number][] = Array.from(
                  priceMap.entries(),
                ).map(([tokenAddr, tokenPrice]) => [
                  tokenAddr,
                  tokenPrice / currentBasePrice,
                ])
                prices.set(baseAddress, new Map(currentPrices))
                return
              }
            }
          }
        } catch (_e) {} // just in case
      }
      const currentPrices = calcTokenAddressPrices(
        pools,
        base,
        this.routerConfig,
        minimumLiquidity * 0 ** base.decimals,
        // minimumLiquidity * 10 ** base.decimals, TODO: revert back in mainnet
        // true,
      )
      const currentPricesMap = new Map<Address, number>()
      Object.entries(currentPrices).forEach(([address, price]) => {
        const currentPriceAddress = toLowerCaseAddress(address as Address)
        currentPricesMap.set(currentPriceAddress, price)
        allTokens.add(currentPriceAddress)
      })
      prices.set(baseAddress, currentPricesMap)
    })

    for (const token of allTokens) {
      const tokenPrices = Array.from(prices.keys())
        .map((t) => prices.get(t))
        .map((t) => t?.get(token))
        .filter(this.hasPrice)
      let price
      // Determine the price based on the number of available prices for the token
      if (tokenPrices.length === 0) {
        // Case 1: No prices available for the token
        price = 0
      } else if (tokenPrices.length === 1) {
        // Case 2: Only one price available for the token
        const single = tokenPrices[0]
        price = single
      } else if (tokenPrices.length === 2 && tokenPrices[0] && tokenPrices[1]) {
        // Case 3: Two prices available for the token, average them
        const price1 = tokenPrices[0]
        const price2 = tokenPrices[1]
        const average = (price1 + price2) / 2
        price = average
      } else {
        // Case 4: More than two prices available for the token, calculate the median
        const sortedPrices = tokenPrices.sort()
        const midIndex = Math.floor(sortedPrices.length / 2)
        const median1 = sortedPrices[midIndex - 1]
        const median2 = sortedPrices[midIndex]

        if (sortedPrices.length % 2 === 0 && median1 && median2) {
          // Case 4.1: Even number of prices, calculate the average of the two middle values
          const medianAverage = (median1 + median2) / 2
          price = medianAverage
        } else {
          // Case 4.2: Odd number of prices, take the middle value as the median
          const median = sortedPrices[midIndex]
          price = median
        }
      }

      // Assign the determined price to the bestPrices object for the current token
      if (price) {
        bestPrices[token] = price
      }
    }
    return bestPrices
  }

  // checks pricesEthalon and pricesCompared. Returns quantity of prices changed more than priceDifference %
  checkPrices(
    pricesEthalon: Record<string, number>,
    pricesCompared: Record<string, number> | undefined,
    priceDifference: number,
  ): [number, number] {
    if (pricesCompared === undefined) return [0, 0]
    const ethalonTokens = Object.keys(pricesEthalon)
    let totalNum = 0
    let diffNum = 0
    ethalonTokens.forEach((eT) => {
      const eP = pricesEthalon[eT] as number
      const cP = pricesCompared[eT]
      if (cP === undefined || eP === 0) return
      ++totalNum
      if (Math.abs(cP / eP - 1) * 100 > priceDifference) ++diffNum
    })
    return [
      totalNum > 0 ? (diffNum / totalNum) * 100 : 0,
      ethalonTokens.length > 0 ? (totalNum / ethalonTokens.length) * 100 : 0,
    ]
  }

  comparePrices(
    pricesEthalon: Record<string, number>,
    pricesCompared: Record<string, number> | undefined,
    levels: number[] = [],
  ) {
    if (pricesCompared === undefined) return
    const ethalonTokens = Object.keys(pricesEthalon)
    const comparedTokens = Object.keys(pricesCompared)
    const lengthDiff = comparedTokens.length - ethalonTokens.length
    if (lengthDiff > 0) logger.info(`${lengthDiff} tokens more`)
    if (lengthDiff < 0) logger.info(`${lengthDiff} tokens less`)
    let totalNum = 0
    let totalR = 0
    let totalShift = 0
    let maxR = 0
    const levelsEx = levels.map((_) => 0)
    ethalonTokens.forEach((eT) => {
      const eP = pricesEthalon[eT] as number
      const cP = pricesCompared[eT]
      if (cP === undefined) {
        //logger.info(`No price for ${eT}`)
      } else {
        if (eP === 0) {
          if (cP > 1e-5)
            logger.info(`Token ${eT} price mismatch ${eP} => ${cP}`)
        } else {
          const s = cP / eP - 1
          totalShift += s
          const r = Math.abs(s)
          ++totalNum
          totalR += r
          maxR = Math.max(r, maxR)
          levels.forEach((l, i) => {
            invariant(levelsEx[i] !== undefined, 'levelsEx[i] !== undefined')
            if (r > l) levelsEx[i] += 1
          })
        }
      }
    })
    logger.info(
      `Compared prices: ${totalNum}/${ethalonTokens.length}, avg diff ${(
        (totalR / totalNum) * 100
      ).toFixed(4)}%, avg shift ${((totalShift / totalNum) * 100).toFixed(
        4,
      )}%, max diff ${(maxR * 100).toFixed(4)}%, ${levels
        .map((l, i) => {
          return `>${l * 100}% - ${(
            ((levelsEx[i] as number) / totalNum) * 100
          ).toFixed(1)}%`
        })
        .join(', ')}`,
    )
  }
}
