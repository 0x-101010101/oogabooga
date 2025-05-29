import { logger } from '@oogabooga/core/logger'
import { jsonrepair } from 'jsonrepair'
import { PriceWatcher } from 'src/PythPriceWatcher'
import { type PriceFeedUpdate, PriceFeedUpdateSchema } from './types'

export class NablaPriceWatcher extends PriceWatcher<PriceFeedUpdate, void> {
  protected logPrefix = '[Nabla Price Watcher]:'
  protected async processPriceUpdates(jsonStr: string) {
    const parsedData = JSON.parse(jsonrepair(jsonStr))
    const parseResult = PriceFeedUpdateSchema.safeParse(parsedData)

    if (!parseResult.success) {
      logger.extractorWarning(
        `${this.logPrefix} Failed to parse pyth price stream ${parseResult.error}`,
      )
      throw new Error(parseResult.error.toString())
    }

    const data = parseResult.data

    await this.processCallbacks(data)
  }

  protected override generateStreamUrl(): string {
    return this.pythBaseEndpoint
  }

  public override init() {
    super.init()
    this.isReadyForStreaming = true
  }
}
