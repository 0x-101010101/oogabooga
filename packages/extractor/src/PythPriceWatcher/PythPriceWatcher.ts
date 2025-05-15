import { AddressMap, reliableFetch, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import * as _ from 'radash'
import { type Address, type Hex, getAddress } from 'viem'
import { PriceResSchema } from './pyth.schema'
import type { PriceWacherCb, PriceWatcherAssetUpdate } from './types'

export class PythPriceWatcher {
  public readonly assetPriceMap: AddressMap<number> = new AddressMap()
  public readonly assetFeedMap: AddressMap<Hex> = new AddressMap()
  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()
  public readonly pythBaseEndpoint: string

  public streamUrl: string

  private retryInterval: number
  public isInitialised: boolean
  public isReadyForStreaming = false
  private streamReader: ReadableStreamDefaultReader<any> | null = null
  private isStreaming: boolean
  private callbacks: PriceWacherCb[] = []
  private lock = false

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    this.retryInterval = retryInterval
    this.isInitialised = false
    this.isStreaming = false
    this.pythBaseEndpoint = pythBaseEndpoint
    this.streamUrl = this.generateStreamUrl()
  }

  public init = (assetIds?: Hex[]) => {
    if (this.isInitialised) {
      throw new Error('[Pyth Price Watcher]: Already Initialised')
    }
    if (assetIds) {
      assetIds.forEach((assetId) => {
        this.assetFeedMap.set(assetId, assetId)
        this.assetPriceMap.set(assetId, 0)
      })
    }
    this.isInitialised = true
    this.streamAssetPrices()
  }

  private streamAssetPrices = async () => {
    try {
      if (!this.isInitialised) {
        throw new Error('Price updater not initialized')
      }
      while (!this.isReadyForStreaming) {
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
      const decoder = new TextDecoder()
      const [err, res] = await reliableFetch(
        new Request(this.generateStreamUrl()),
      )

      if (err || !res.body) {
        throw new Error(
          `[Pyth Price Watcher]: HTTP error! Status: ${res?.status}`,
        )
      }
      if (typeof res.body.getReader !== 'function') {
        throw new Error(
          '[Pyth Price Watcher]: Response body is not streamable.',
        )
      }
      this.streamReader =
        res.body.getReader() as ReadableStreamDefaultReader<any>

      let streamFinished = false
      this.isStreaming = true
      let buffer = ''
      let braceCount = 0

      while (!streamFinished && this.isStreaming) {
        const { value, done } = await this.streamReader?.read()!

        streamFinished = done
        if (!value) continue

        const decodedStream = decoder.decode(value, { stream: true })
        const stream = decodedStream.slice(5, decodedStream.length - 1)
        buffer += stream

        while (true) {
          if (buffer.length === 0 || buffer[0] !== '{') {
            buffer = buffer.slice(
              buffer.indexOf('{') !== -1 ? buffer.indexOf('{') : buffer.length,
            )
            break // Wait for more data
          }

          braceCount = 1
          let i = 1

          for (; i < buffer.length; i++) {
            if (buffer[i] === '{') {
              braceCount++
            } else if (buffer[i] === '}') {
              braceCount--
              if (braceCount !== 0) continue
              const jsonStr = buffer.slice(0, i + 1)
              buffer = buffer.slice(i + 1)

              const parsedData = JSON.parse(jsonStr)
              const parseResult = PriceResSchema.safeParse(parsedData)

              if (!parseResult.success) {
                throw new Error(
                  `Failed to parse pyth price stream ${parseResult.error}`,
                )
              }
              const data = parseResult.data
              const updatedFeeData = `0x${data.binary.data[0]}` satisfies Hex
              const updatedAssets: PriceWatcherAssetUpdate[] = []

              for (const { id, price } of data.parsed) {
                const asset = this.poolToFeedIdMap.get(`0x${id}`)
                if (!asset) continue

                const newPrice = Number(price.price)
                this.assetPriceMap.set(asset, newPrice)
                updatedAssets.push({ asset, feedId: id, price: newPrice })
              }

              if (updatedAssets.length > 0) {
                const [error] = await safeTry(
                  this.processCallbacks(updatedAssets, updatedFeeData),
                )
                if (error) {
                  throw new Error(
                    'Error while processing pyth pricewatcher callback',
                  )
                }
              }
              break
            }
          }

          if (i === buffer.length && braceCount > 0) break
          if (braceCount === 0 && i < buffer.length) {
            buffer = buffer.slice(i)
          } else {
            buffer = ''
            break
          }
        }
      }
    } catch (error) {
      logger.extractorWarning(`HSV2: Updated Prices: Failed ${error}`)
      setTimeout(() => this.streamAssetPrices(), this.retryInterval)
    } finally {
      this.isStreaming = false
    }
  }

  private processCallbacks = async (
    updatedAssets: PriceWatcherAssetUpdate[],
    updatedFeeData: Hex,
  ) => {
    while (this.lock) {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    this.lock = true
    try {
      this.callbacks.forEach((cb) => {
        const [error, __] = _.try(() => cb(updatedAssets, updatedFeeData))()
        if (error)
          logger.error(`[Pyth Price Watcher]: Callback error: ${error}`)
      })
    } finally {
      this.lock = false
    }
  }

  public addCallback = (cb: PriceWacherCb) => {
    this.callbacks.push(cb)
  }

  public removeCallback = (cb: PriceWacherCb) => {
    const index = this.callbacks.indexOf(cb)
    if (index !== -1) {
      this.callbacks.splice(index, 1)
    }
  }

  public addRegisteredAsset = (asset: Address | Hex) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.streamUrl = this.generateStreamUrl()
      this.isReadyForStreaming = true
    }
  }

  public addFactoryPool = (_asset: Address | string, feedId: Hex) => {
    const asset = getAddress(_asset)
    if (!this.assetFeedMap.has(asset)) {
      this.assetFeedMap.set(asset, feedId)
      this.poolToFeedIdMap.set(feedId, asset)
      this.streamUrl = this.generateStreamUrl()
      this.isReadyForStreaming = true
    }
  }

  public stopPriceWatcher = () => {
    if (!this.isInitialised || !this.isStreaming) {
      throw new Error(
        '[Pyth Price Watcher]: Price watcher not running or already stopped',
      )
    }
    this.isStreaming = false
    if (this.streamReader) {
      this.streamReader.cancel()
    }

    this.isInitialised = false
    this.isReadyForStreaming = false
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
