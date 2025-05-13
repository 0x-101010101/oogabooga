import { AddressMap, reliableFetch } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { PriceRes } from 'src/HoneySwap/v2/PriceUpdater/types'
import { type Address, type Hex, getAddress } from 'viem'

export class PythPriceWatcher {
  public readonly assetPriceMap: AddressMap<number> = new AddressMap()
  public readonly assetFeedMap: AddressMap<Hex> = new AddressMap()
  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()
  public readonly pythBaseEndpoint: string

  public streamUrl: string

  private retryInterval: number
  public isInitialised: boolean
  private streamReader: ReadableStreamDefaultReader<any> | null = null
  private isStreaming: boolean

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    this.retryInterval = retryInterval
    this.isInitialised = false
    this.isStreaming = false
    this.pythBaseEndpoint = pythBaseEndpoint
    this.streamUrl = this.generateStreamUrl()
  }

  public init = (assetIds?: Hex[], cb?: () => void) => {
    if (this.isInitialised) {
      throw new Error('Already Initialised')
    }
    if (assetIds) {
      assetIds.forEach((assetId) => {
        this.assetFeedMap.set(assetId, assetId)
        this.assetPriceMap.set(assetId, 0)
      })
    }
    this.isInitialised = true
    this.streamAssetPrices(cb)
  }

  private streamAssetPrices = async (callBack?: () => void) => {
    try {
      if (!this.isInitialised) {
        throw new Error('Price updater not initialized')
      }
      const decoder = new TextDecoder()
      const [err, res] = await reliableFetch(
        new Request(this.generateStreamUrl()),
      )

      if (err || !res.body) {
        throw new Error(`HTTP error! Status: ${res?.status}`)
      }

      if (typeof res.body.getReader !== 'function') {
        throw new Error(
          'Response body is not streamable or getReader is not available',
        )
      }
      this.streamReader =
        res.body.getReader() as ReadableStreamDefaultReader<any>

      let streamFinished = false
      this.isStreaming = true

      while (!streamFinished && this.isStreaming) {
        const { value, done } = await this.streamReader?.read()!

        streamFinished = done
        if (!value) continue

        const decodedStream = decoder.decode(value, { stream: true })
        const stream = decodedStream.slice(5, decodedStream.length - 1)

        try {
          const data = JSON.parse(stream) as PriceRes

          for (const { id, price } of data.parsed) {
            const asset = this.poolToFeedIdMap.get(`0x${id}`)
            if (!asset) continue

            this.assetPriceMap.set(`${'0x'}${id}`, Number(price.price))
            callBack?.()
          }
        } catch (_: any) {}
      }
    } catch (error) {
      logger.extractorWarning(`HSV2: Updated Prices: Failed ${error}`)
      setTimeout(() => this.streamAssetPrices(callBack), this.retryInterval)
    } finally {
      this.isStreaming = false
    }
  }

  public addRegisteredAsset = (asset: Address | Hex) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public addFactoryPool = (_asset: Address | string, feedId: Hex) => {
    const asset = getAddress(_asset)
    if (!this.assetFeedMap.has(asset)) {
      this.assetFeedMap.set(asset, feedId)
      this.poolToFeedIdMap.set(feedId, asset)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public stopPriceWatcher = () => {
    if (!this.isInitialised || !this.isStreaming) {
      throw new Error('Price watcher not running or already stopped')
    }
    this.isStreaming = false
    if (this.streamReader) {
      this.streamReader.cancel()
    }

    this.isInitialised = false
  }

  public setRetryInterval = (retryInterval: number) => {
    this.retryInterval = retryInterval
  }

  private generateStreamUrl = (): string => {
    const params = new URLSearchParams()
    this.poolToFeedIdMap.forEach((_, feedId) => {
      params.append('ids[]', feedId)
    })
    return `${this.pythBaseEndpoint}?${params.toString()}`
  }
}
