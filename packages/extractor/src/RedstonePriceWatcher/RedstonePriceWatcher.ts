import { AddressMap } from '@oogabooga/core'
import type { z } from '@oogabooga/core/zod'
import { type Address, getAddress } from 'viem'
import { PriceWatcher } from '../PythPriceWatcher/PriceWatcher'
import { RedstoneMultiPriceResSchema } from './redstone.schema'

export class RedstonePriceWatcher extends PriceWatcher<
  typeof RedstoneMultiPriceResSchema,
  void
> {
  protected logPrefix = '[Redstone Price Watcher]:'
  public readonly tokenToSymbol: AddressMap<string> = new AddressMap()
  public readonly symbolToToken: Map<string, Address> = new Map()
  public readonly redstoneBaseEndpoint: string

  constructor(redstoneBaseEndpoint: string, retryInterval: number) {
    super(redstoneBaseEndpoint, retryInterval, RedstoneMultiPriceResSchema)
    this.redstoneBaseEndpoint = redstoneBaseEndpoint
  }

  public addFeedAssetPair = (_asset: Address | string, symbol: string) => {
    const asset = getAddress(_asset)
    if (!this.tokenToSymbol.has(asset)) {
      this.tokenToSymbol.set(asset, symbol)
    }
    if (!this.symbolToToken.has(symbol)) {
      this.symbolToToken.set(symbol, asset)
    }
  }
  public override generateStreamUrl(): string {
    // Collect all symbols from the map
    const symbols = Array.from(this.tokenToSymbol.values())

    return `${this.redstoneBaseEndpoint}?symbols=${symbols.join(',')}`
  }

  public updateLastUpdate(
    priceRes: z.infer<typeof RedstoneMultiPriceResSchema>,
  ) {
    // Get all price data from the object
    const priceDataArray = Object.values(priceRes)

    if (priceDataArray.length > 0) {
      // Find the most recent timestamp across all symbols
      const mostRecentTimestamp = Math.max(
        ...priceDataArray.map((data) => data.timestamp),
      )

      // Only update if the new publish time is more recent than the current lastUpdateTime
      if (!this.lastUpdateTime || mostRecentTimestamp > this.lastUpdateTime) {
        this.lastUpdateTime = mostRecentTimestamp
      }
    }
  }
}
