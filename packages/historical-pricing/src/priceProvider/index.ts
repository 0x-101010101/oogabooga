import { toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { createHistoricalPricingDb } from '@oogabooga/database'
import type { ExtractorClient } from '@oogabooga/router'
import type { LogFilter2 } from '@sushiswap/extractor'
import { type ExtractorSupportedChainId, STABLES } from 'sushi/config'
import { WNATIVE } from 'sushi/currency'
import { BalancerV2Error } from 'sushi/error'
import { type RPool, type RToken, calcTokenAddressPrices } from 'sushi/tines'
import type { Address, Block } from 'viem'
import { formatPrice } from '../Utils'
import { PriceHistoryRepository } from '../repository'
import { Currency, type PriceRouterResponse } from '../types'

export class PriceProvider {
  public hasPrice = (input: number | undefined): input is number =>
    input !== undefined

  private readonly extractorClient: ExtractorClient
  private readonly logFilter: LogFilter2
  private readonly chainId: ExtractorSupportedChainId
  private readonly priceUpdateInterval: number
  private priceRepository: PriceHistoryRepository

  private prices: Record<Currency, PriceRouterResponse> = {
    [Currency.USD]: {},
    [Currency.NATIVE]: {},
  }

  constructor(
    extractorClient: ExtractorClient,
    logFilter: LogFilter2,
    pricingDbUrl: string,
    priceUpdateInterval: number,
  ) {
    this.chainId = extractorClient.chainId
    this.priceRepository = new PriceHistoryRepository(
      createHistoricalPricingDb(pricingDbUrl),
      this.chainId,
    )
    this.priceUpdateInterval = priceUpdateInterval
    this.extractorClient = extractorClient
    this.logFilter = logFilter
  }
  updatePriceForAllBase() {
    this.logFilter.start()
    for (const currency in this.prices) {
      this.updatePrices(currency as Currency)
    }
  }

  async updatePrices(currency: Currency) {
    try {
      const block = this.logFilter.lastProcessedBlock
      if (!block?.number) return

      const pools = this.extractorClient
        .getCurrentPoolCodes()
        .map((pc) => pc.pool)

      await this.getPrices(this.chainId, currency, pools, block as any)
    } catch (e) {
      if (e instanceof BalancerV2Error) {
      } else {
        logger.error('updatePrices error', e)
      }
    } finally {
      setTimeout(() => this.updatePrices(currency), this.priceUpdateInterval)
    }
  }

  async getPrices(
    chainId: ExtractorSupportedChainId,
    currency: Currency,
    pools: RPool[],
    block: Block,
  ) {
    const start = performance.now()
    const bases =
      currency === Currency.USD
        ? (STABLES[chainId] as unknown as RToken[])
        : [WNATIVE[chainId] as RToken]

    const minimumLiquidity = currency === Currency.USD ? 1000 : 1
    const prices: Map<Address, Map<Address, number>> = new Map()
    const allTokens: Set<Address> = new Set()
    const bestPrices: Map<Address, number> = new Map()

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
        } catch (error) {
          logger.warning(
            `Historical Pricing: error caught while handling price updates`,
            error,
          )
        }
      }
      const currentPrices = calcTokenAddressPrices(
        pools,
        base,
        minimumLiquidity * 0 ** base.decimals,
      )
      const currentPricesMap = new Map<Address, number>()

      Object.entries(currentPrices).forEach(([address, price]) => {
        const currentPriceAddress = toLowerCaseAddress(address as Address)
        currentPricesMap.set(currentPriceAddress, price)
        allTokens.add(currentPriceAddress)
      })
      prices.set(baseAddress, currentPricesMap)
      this.updateBestPrices(prices, allTokens, bestPrices)
    }

    const priceEntries = Array.from(bestPrices.entries())
      .map(([address, price]) => {
        if (!block?.number || !price) return null
        return {
          address: address as Address,
          block_number: Number(block.number),
          price: formatPrice(Number(price)),
          chain_id: this.chainId.toString(),
          timestamp: new Date(),
          created_at: new Date(),
        }
      })
      .filter((entry) => entry !== null) as any

    await this.updateDbWithPriceData(Number(block?.number), priceEntries)
  }

  private async updateDbWithPriceData(blockNumber: number, priceData: any[]) {
    const batchSize = 200
    const totalOperations = priceData.length
    try {
      for (
        let startIndex = 0;
        startIndex < totalOperations;
        startIndex += batchSize
      ) {
        const endIndex = Math.min(startIndex + batchSize, totalOperations)
        const batchedEntries = priceData.slice(startIndex, endIndex)

        await this.priceRepository.addTablesData(batchedEntries)
      }
      logger.info(`Successfully updated price data for block ${blockNumber}`)
    } catch (error) {
      logger.error('Error updating DB with price data', error)
    }
  }

  // this code is ported from the original Price Provider
  // from the router package
  private updateBestPrices(
    prices: Map<Address, Map<Address, number>>,
    allTokens: Set<Address>,
    bestPrices: Map<Address, number>,
  ) {
    for (const token of allTokens) {
      const tokenPrices = Array.from(prices.keys())
        .map((t) => prices.get(t))
        .map((t) => t?.get(token))
        .filter(this.hasPrice)
      let price
      if (tokenPrices.length === 0) {
        price = 0
      } else if (tokenPrices.length === 1) {
        const single = tokenPrices[0]
        price = single
      } else if (tokenPrices.length === 2 && tokenPrices[0] && tokenPrices[1]) {
        const price1 = tokenPrices[0]
        const price2 = tokenPrices[1]
        const average = (price1 + price2) / 2
        price = average
      } else {
        const sortedPrices = tokenPrices.sort()
        const midIndex = Math.floor(sortedPrices.length / 2)
        const median1 = sortedPrices[midIndex - 1]
        const median2 = sortedPrices[midIndex]

        if (sortedPrices.length % 2 === 0 && median1 && median2) {
          const medianAverage = (median1 + median2) / 2
          price = medianAverage
        } else {
          const median = sortedPrices[midIndex]
          price = median
        }
      }
      if (price) bestPrices.set(token, price)
    }
  }
}
