import { toLowerCaseAddress } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { ExtractorClient } from '@oogabooga/router'
import type { LogFilter2 } from '@sushiswap/extractor'
import { type ExtractorSupportedChainId, STABLES } from 'sushi/config'
import { WNATIVE } from 'sushi/currency'
import { type RToken, calcTokenAddressPrices } from 'sushi/tines'
import type { Address } from 'viem'
import { formatPrice } from '../Utils'
import { PriceHistoryRepository } from '../repository/repository'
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
  private blockQueue: Map<number, any[]> = new Map()

  constructor(
    extractorClient: ExtractorClient,
    logFilter: LogFilter2,
    pricingDbUrl: string,
    priceUpdateInterval: number,
  ) {
    this.chainId = extractorClient.chainId
    this.priceRepository = new PriceHistoryRepository(
      pricingDbUrl,
      this.chainId,
    )
    this.priceUpdateInterval = priceUpdateInterval
    this.extractorClient = extractorClient
    this.logFilter = logFilter
  }

  updatePriceForAllBase() {
    this.logFilter.start()
    for (const currency in this.prices) {
      this.processBlock(currency as Currency)
    }
  }

  private processBlock(currency: Currency) {
    try {
      const block = this.logFilter.lastProcessedBlock
      if (!block?.number) return

      this.enqueueBlock(currency as Currency, block.number)
      this.processQueue()
    } finally {
      setTimeout(() => this.processBlock(currency), this.priceUpdateInterval)
    }
  }

  private enqueueBlock(currency: Currency, blockNumber: number) {
    const priceData = this.getPriceDataForBlock(currency, blockNumber)
    this.blockQueue.set(blockNumber, priceData as any)
  }

  private async processQueue() {
    if (this.blockQueue.size === 0) return
    const sortedBlockNumbers = Array.from(this.blockQueue.keys()).sort()

    for (const blockNumber of sortedBlockNumbers) {
      const priceData = this.blockQueue.get(blockNumber)
      if (priceData) {
        await this.updateDbWithPriceData(blockNumber, priceData)
      }
      this.blockQueue.delete(blockNumber)
    }
  }

  private getPriceDataForBlock(currency: Currency, blockNumber: number) {
    const start = performance.now()
    const bases =
      currency === Currency.USD
        ? (STABLES[this.chainId] as unknown as RToken[])
        : [WNATIVE[this.chainId] as RToken]

    const minimumLiquidity = currency === Currency.USD ? 1000 : 1
    const prices: Map<Address, Map<Address, number>> = new Map()
    const allTokens: Set<Address> = new Set()
    const bestPrices: Map<Address, number> = new Map()

    for (const base of bases) {
      const baseAddress = toLowerCaseAddress(base.address as Address)

      if (allTokens.has(baseAddress)) {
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
                `Historical Pricing: updatePrices(${base.name}): ${Math.round(
                  performance.now() - start,
                )}ms cpu time`,
              )
              return
            }
          }
        }
      }
      const pools = this.extractorClient
        .getCurrentPoolCodes()
        .map((pc) => pc.pool)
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
      this.calculateBestPrices(prices, allTokens, bestPrices)
    }

    return Array.from(bestPrices.entries()).map(([address, price]) => ({
      address: address as Address,
      block_number: blockNumber,
      price: formatPrice(Number(price)),
      timestamp: new Date(),
      created_at: new Date(),
    }))
  }

  private async updateDbWithPriceData(blockNumber: number, priceData: any[]) {
    const batchSize = 100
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

  private calculateBestPrices(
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
