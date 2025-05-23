import {
  AddressMap,
  reliableFetch,
  safeError,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { jsonrepair } from 'jsonrepair'
import * as _ from 'radash'
import { type Address, type Hex, getAddress } from 'viem'
import { PriceResSchema } from './pyth.schema'
import type { PriceWacherCb, PriceWatcherAssetUpdate } from './types'

export class PythPriceWatcher {
  public readonly assetPriceMap: AddressMap<number> = new AddressMap()
  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()
  public readonly pythBaseEndpoint: string
  private readonly MAX_BUFFER_LENGTH = 2 * (1024 * 1024) // 2MB;

  private streamReader: ReadableStreamDefaultReader<any> | null
  private callbacks: PriceWacherCb[]
  private isInitialised: boolean
  private isReadyForStreaming: boolean
  private retryInterval: number
  private isStreaming: boolean
  private lock: boolean

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    this.retryInterval = retryInterval
    this.isInitialised = false
    this.isStreaming = false
    this.isReadyForStreaming = false
    this.lock = false
    this.streamReader = null
    this.callbacks = []
    this.pythBaseEndpoint = pythBaseEndpoint
  }

  public init = () => {
    if (this.isInitialised) {
      throw new Error('[Pyth Price Watcher]: Already Initialised')
    }
    this.isInitialised = true
    this.streamAssetPrices()
  }

  private streamAssetPrices = async () => {
    if (!this.isInitialised) {
      throw new Error('Price updater not initialized')
    }

    while (!this.isReadyForStreaming) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    try {
      const [err, res] = await reliableFetch(
        new Request(this.generateStreamUrl()),
      )
      if (err || !res.body || typeof res.body.getReader !== 'function') {
        logger.extractorWarning(
          `[Pyth Price Watcher]: Response body is not streamable`,
        )
        setTimeout(() => this.streamAssetPrices(), this.retryInterval)
        return
      }

      this.streamReader = res.body.getReader() as ReadableStreamDefaultReader
      const decoder = new TextDecoder()
      let buffer = ''
      this.isStreaming = true

      while (this.isStreaming) {
        const { value, done } = await this.streamReader.read()
        if (done) {
          this.isStreaming = false
          break
        }
        if (!value) continue

        buffer += decoder.decode(value, { stream: true })
        while (buffer.length > 0) {
          const [jsonStr, remainingBuffer] =
            this.extractPricesFromStream(buffer)

          if (!jsonStr) break
          buffer = remainingBuffer
          const [error] = await safeTry(this.processPriceUpdates(jsonStr))

          if (error) {
            logger.extractorWarning(
              `[Pyth Price Updater]: failed to update prices`,
              error,
            )
            this.isStreaming = false
            break
          }

          if (buffer.length > this.MAX_BUFFER_LENGTH) {
            logger.extractorWarning(
              `[Pyth Price Watcher]: Buffer exceeded max size of ${this.MAX_BUFFER_LENGTH} characters, canceling stream`,
            )
            this.isStreaming = false
          }
        }
      }
    } catch (error) {
      logger.extractorError(
        '[Pyth PriceWatcher]: error in stream asset prcices',
        error,
      )
    } finally {
      this.isStreaming = false
      // Await to ensure closure of current stream before restarting
      if (this.streamReader) {
        await this.streamReader.cancel()
        this.streamReader = null
      }
      setTimeout(() => this.streamAssetPrices(), this.retryInterval)
    }
  }

  private extractPricesFromStream(buffer: string): [string | null, string] {
    const startIndex = buffer.indexOf('{')
    if (startIndex === -1) return [null, '']

    let braceCount = 0
    let endIndex = 0
    buffer = buffer.slice(startIndex)

    for (let i = 0; i < buffer.length; i++) {
      if (buffer[i] === '{') braceCount++
      else if (buffer[i] === '}') {
        braceCount--
        if (braceCount === 0) {
          endIndex = i + 1
          const jsonStr = buffer.slice(0, endIndex)
          const remainingBuffer = buffer.slice(endIndex)
          return [jsonStr, remainingBuffer]
        }
      }
    }
    return [null, buffer]
  }

  private async processPriceUpdates(jsonStr: string) {
    const parsedData = JSON.parse(jsonrepair(jsonStr))
    const parseResult = PriceResSchema.safeParse(parsedData)

    if (!parseResult.success) {
      logger.extractorWarning(
        `[Pyth Price Watcher]: Failed to parse pyth price stream ${parseResult.error}`,
      )
      return safeError(new Error(parseResult.error.toString()))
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
      const [error] = await safeTry(
        this.processCallbacks(updatedAssets, updatedFeeData),
      )
      if (error) return safeError(error)
    }
    return safeResult(true)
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

  public addFeedAssetPair = (_asset: Address | string, feedId: Hex) => {
    const asset = getAddress(_asset)
    if (!this.poolToFeedIdMap.has(asset)) {
      this.poolToFeedIdMap.set(feedId, asset)
      this.isReadyForStreaming = true

      if (this.streamReader) {
        this.isStreaming = false
        this.streamReader.cancel()
        this.streamReader = null
      }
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
