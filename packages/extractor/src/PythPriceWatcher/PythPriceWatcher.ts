import { AddressMap } from '@oogabooga/core'
import type { z } from '@oogabooga/core/zod'
import { type Address, getAddress, type Hex } from 'viem'
import { PriceWatcher } from './PriceWatcher'
import { PriceResSchema } from './pyth.schema'

export class PythPriceWatcher extends PriceWatcher<
  typeof PriceResSchema,
  void
> {
  protected logPrefix = '[Pyth Price Watcher]:'
  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    super(pythBaseEndpoint, retryInterval, PriceResSchema)
  }

  public addFeedAssetPair = (_asset: Address | string, feedId: Hex) => {
    const asset = getAddress(_asset)
    if (!this.poolToFeedIdMap.has(feedId)) {
      this.poolToFeedIdMap.set(feedId, asset)
    }
  }

  public override generateStreamUrl(): string {
    const params = new URLSearchParams()

    if (!this.poolToFeedIdMap.size) {
      return ''
    }

    this.poolToFeedIdMap.forEach((_, feedId) => {
      params.append('ids[]', feedId)
    })
    return `${this.pythBaseEndpoint}?${params.toString()}`
  }

  public updateLastUpdate(priceRes: z.infer<typeof PriceResSchema>) {
    const publishTime = priceRes.parsed[0]

    if (publishTime) {
      this.lastUpdateTime = priceRes.parsed[0].price.publish_time
    }
  }
}
