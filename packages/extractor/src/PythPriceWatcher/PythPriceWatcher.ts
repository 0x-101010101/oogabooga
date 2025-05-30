import { AddressMap, loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type Address, type Hex, getAddress } from 'viem'
import { PriceResSchema } from './pyth.schema'
import type {
  CallbackType,
  PriceWatcherAssetUpdate,
  PriceWatcherCbParam,
} from './types'

export class PythPriceWatcher {
  protected readonly assetPriceMap: AddressMap<number> = new AddressMap()
  protected retryInterval: number
  protected logPrefix = '[Price Watcher]:'
  protected callbacks: CallbackType<PriceWatcherCbParam, void>[] = []
  protected lock = false

  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()
  public readonly pythBaseEndpoint: string

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    this.retryInterval = retryInterval
    this.pythBaseEndpoint = pythBaseEndpoint

    loopInterval(async () => {
      if (!logger.hasBeenInitializedValue) {
        return
      }
      this.streamAssetPrices()
    }, this.retryInterval)
  }

  private streamAssetPrices = async () => {
    if (this.poolToFeedIdMap.size === 0) return

    const [error, res] = await reliableFetchJson(
      PriceResSchema,
      new Request(this.generateStreamUrl()),
    )
    if (error) {
      logger.extractorWarning(
        `${this.logPrefix} Response body is not streamable`,
        error,
      )
      return
    }
    const updatedFeeData: Hex = `0x${res.binary.data[0]}`
    const updatedAssets: PriceWatcherAssetUpdate[] = []

    for (const { id, price } of res.parsed) {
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

  async processCallbacks(cbParam: PriceWatcherCbParam) {
    while (this.lock) {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    this.lock = true

    for (const cb of this.callbacks) {
      try {
        await cb(cbParam)
      } catch (err) {
        logger.error(`${this.logPrefix} Callback error: ${err}`)
      }
    }

    this.lock = false
  }

  public addCallback(cb: CallbackType<PriceWatcherCbParam, void>) {
    this.callbacks.push(cb)
  }

  public removeCallback(cb: CallbackType<PriceWatcherCbParam, void>) {
    const index = this.callbacks.indexOf(cb)
    if (index !== -1) {
      this.callbacks.splice(index, 1)
    }
  }

  public addFeedAssetPair = (_asset: Address | string, feedId: Hex) => {
    const asset = getAddress(_asset)
    if (!this.poolToFeedIdMap.has(asset)) {
      this.poolToFeedIdMap.set(feedId, asset)
    }
  }

  public setRetryInterval(retryInterval: number) {
    this.retryInterval = retryInterval
  }

  protected generateStreamUrl(): string {
    const params = new URLSearchParams()
    this.poolToFeedIdMap.forEach((_, feedId) => {
      params.append('ids[]', feedId.slice(2, feedId.length))
    })
    return `${this.pythBaseEndpoint}?${params.toString()}`
  }
}
