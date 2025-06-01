import type { z } from '@oogabooga/core/zod'
import { PriceWatcher } from 'src/PythPriceWatcher'
import { PriceFeedUpdateSchema } from './types'
export class NablaPriceWatcher extends PriceWatcher<
  typeof PriceFeedUpdateSchema,
  void
> {
  protected logPrefix = '[Nabla Price Watcher]:'

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    super(pythBaseEndpoint, retryInterval, PriceFeedUpdateSchema)
  }

  public override generateStreamUrl(): string {
    return this.pythBaseEndpoint
  }

  public updateLastUpdate(priceRes: z.infer<typeof PriceFeedUpdateSchema>) {
    const publishTime = priceRes.parsed[0]

    if (publishTime) {
      this.lastUpdateTime = priceRes.parsed[0].price.publish_time
    }
  }
}
