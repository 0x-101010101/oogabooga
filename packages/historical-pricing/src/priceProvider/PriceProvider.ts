import { toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type ExtractorSupportedChainId, STABLES } from 'sushi/config'
import { WNATIVE } from 'sushi/currency'
import { BalancerV2Error } from 'sushi/error'
import { type RPool, type RToken, calcTokenAddressPrices } from 'sushi/tines'
import type { Address } from 'viem'
import { Currency, type PriceRouterResponse } from '../types'
import type { PriceExtractorClient } from './PriceExtractorClient'

export class PriceProvider {
  config: Record<string, any> | undefined
  unwatchBlocks?: () => void
  extractorClient: PriceExtractorClient
  chainId: ExtractorSupportedChainId
  priceUpdateInterval = 2 // SECONDS
  prices: Record<Currency, PriceRouterResponse> = {
    [Currency.USD]: {},
    [Currency.NATIVE]: {},
  }
  hasPrice = (input: number | undefined): input is number => input !== undefined

  constructor(
    extractorClient: PriceExtractorClient,
    priceConfig?: Record<string, any>,
  ) {
    this.extractorClient = extractorClient
    this.config = priceConfig
    this.chainId = extractorClient.chainId as ExtractorSupportedChainId
  }

  updatePriceForAllBase() {
    for (const currency in this.prices) {
      this.updatePrices(currency as Currency)
    }
  }

  updatePrices(currency: Currency) {
    try {
      const pools = this.extractorClient
        .getCurrentPoolCodes()
        .map((pc) => pc.pool)

      this.getPrices(this.chainId, currency, pools)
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
    return this.calculateTokenPrices(bases, pools, minimumLiquidity)
  }

  calculateTokenPrices(
    bases: RToken[],
    pools: RPool[],
    minimumLiquidity: number,
  ) {
    const start = performance.now()
    const currentPricesMap = new Map<Address, number>()
    const prices: Map<Address, Map<Address, number>> = new Map()
    const allTokens: Set<Address> = new Set()

    for (const base of bases) {
      const baseAddress = toLowerCaseAddress(base.address as Address)
      if (allTokens.has(baseAddress)) {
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

                logger.info(
                  `Historical Pricing: updatePrices(${base.name}): ${pools.length} pools (${Math.round(
                    performance.now() - start,
                  )}ms cpu time)`,
                )

                return
              }
            }
          }
        } catch (_e) {} // just in case
      }
      const currentPrices = calcTokenAddressPrices(
        pools,
        base,
        minimumLiquidity * 0 ** base.decimals,
      )
      Object.entries(currentPrices).forEach(([address, price]) => {
        const currentPriceAddress = toLowerCaseAddress(address as Address)
        currentPricesMap.set(currentPriceAddress, price)
        allTokens.add(currentPriceAddress)
      })
      prices.set(baseAddress, currentPricesMap)

      logger.info(
        `Historical Pricing: updatePrices(${base.name}): ${pools.length} pools (${Math.round(
          performance.now() - start,
        )}ms cpu time)`,
      )
    }
    // console.log(prices)
    return prices
  }
}
