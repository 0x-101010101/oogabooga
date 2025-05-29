import { logger } from '@oogabooga/core/logger'
import { jsonrepair } from 'jsonrepair'
import type { Hex } from 'viem'
import { PriceWatcher } from './PriceWatcher'
import { PriceResSchema } from './pyth.schema'
import type { PriceWatcherAssetUpdate, PriceWatcherCbParam } from './types'

export class PythPriceWatcher extends PriceWatcher<PriceWatcherCbParam, void> {
  protected logPrefix = '[Pyth Price Watcher]:'
  protected async processPriceUpdates(jsonStr: string) {
    const parsedData = JSON.parse(jsonrepair(jsonStr))
    const parseResult = PriceResSchema.safeParse(parsedData)

    if (!parseResult.success) {
      logger.extractorWarning(
        `${this.logPrefix} Failed to parse pyth price stream ${parseResult.error}`,
      )
      throw new Error(parseResult.error.toString())
    }

    const data = parseResult.data
    const updatedFeeData: Hex = `0x${data.binary.data[0]}`
    const updatedAssets: PriceWatcherAssetUpdate[] = []

    for (const { id, price } of data.parsed) {
      const asset = this.poolToFeedIdMap.get(`0x${id}`)
      if (!asset) continue
      const newPrice = Number(price.price)
      this.assetPriceMap.set(asset, newPrice)
      updatedAssets.push({ asset, feedId: id, price: newPrice })
    }

    if (updatedAssets.length > 0) {
      await this.processCallbacks({ updatedAssets, updatedFeeData })
    }
  }
}
