import { AddressMap, reliableFetch, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type Address, type Hex, getAddress } from 'viem'
import type { CallbackType } from './types'

export abstract class PriceWatcher<cbParam, cbReturn> {
  protected readonly assetPriceMap: AddressMap<number> = new AddressMap()
  protected retryInterval: number
  protected streamReader: ReadableStreamDefaultReader<any> | null = null
  protected isStreaming: boolean
  protected logPrefix = '[Price Watcher]:'
  protected callbacks: CallbackType<cbParam, cbReturn>[] = []
  protected lock = false

  public readonly poolToFeedIdMap: AddressMap<Address> = new AddressMap()
  public readonly pythBaseEndpoint: string
  private readonly MAX_BUFFER_LENGTH = 2 * (1024 * 1024) // 2MB;
  public isInitialised: boolean
  public isReadyForStreaming = false

  constructor(pythBaseEndpoint: string, retryInterval: number) {
    this.retryInterval = retryInterval
    this.isInitialised = false
    this.isStreaming = false
    this.pythBaseEndpoint = pythBaseEndpoint
  }

  protected abstract processPriceUpdates(jsonString: string): Promise<void>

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

  public init() {
    if (this.isInitialised) {
      throw new Error(`${this.logPrefix} Already Initialized`)
    }
    this.isInitialised = true
    this.streamAssetPrices()
  }

  async processCallbacks(cbParam: cbParam) {
    while (this.lock) {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    this.lock = true

    for (const cb of this.callbacks) {
      try {
        await cb(cbParam)
      } catch (err) {
        logger.error(`[Pyth Price Watcher]: Callback error: ${err}`)
      }
    }

    this.lock = false
  }

  public addCallback(cb: CallbackType<cbParam, cbReturn>) {
    this.callbacks.push(cb)
  }

  public removeCallback(cb: CallbackType<cbParam, cbReturn>) {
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
        this.streamReader.cancel()
        this.streamReader = null
      }
    }
  }

  public stopPriceWatcher() {
    if (!this.isInitialised || !this.isStreaming) {
      throw new Error(
        `${this.logPrefix}  Price watcher not running or already stopped`,
      )
    }
    this.isStreaming = false
    if (this.streamReader) {
      this.streamReader.cancel()
    }

    this.isInitialised = false
    this.isReadyForStreaming = false
  }

  public setRetryInterval(retryInterval: number) {
    this.retryInterval = retryInterval
  }

  protected generateStreamUrl(): string {
    const params = new URLSearchParams()
    this.poolToFeedIdMap.forEach((_, feedId) => {
      params.append('ids[]', feedId)
    })
    return `${this.pythBaseEndpoint}?${params.toString()}`
  }
}
