import { logger } from '@oogabooga/core/logger'
import type { ExtractorSupportedChainId } from 'sushi/config'
import { BalancerV2Error } from 'sushi/error'
import { type RPool, calcTokenPricesForAllPools } from 'sushi/tines'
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
    this.extractorClient.client.watchBlocks({
      onBlock: (_block) => {
        this.updatePrices()
      },
    })
  }

  updatePrices() {
    try {
      const pools = this.extractorClient
        .getCurrentPoolCodes()
        .map((pc) => pc.pool)

      this.getPrices(pools)
    } catch (e) {
      if (e instanceof BalancerV2Error) {
      } else {
        logger.error('updatePrices error', e)
      }
    }
  }

  getPrices(pools: RPool[]) {
    return this.calculateTokenPrices(pools)
  }

  calculateTokenPrices(pools: RPool[]) {
    const prices = calcTokenPricesForAllPools(pools)
    // console.log(prices)
    return prices
  }
}
