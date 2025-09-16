import { loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import type { CallbackType } from './types'

export abstract class PriceWatcher<T extends z.ZodTypeAny, cbReturn> {
  private schema: T
  protected retryInterval: number
  protected logPrefix = '[Price Watcher]:'
  protected callbacks: CallbackType<z.infer<T>, cbReturn>[] = []
  protected lock = false
  private _lastUpdateTime = 0

  public readonly pythBaseEndpoint: string

  abstract generateStreamUrl(): string
  abstract updateLastUpdate(cbParam: z.infer<T>): cbReturn

  constructor(pythBaseEndpoint: string, retryInterval: number, priceSchema: T) {
    this.retryInterval = retryInterval
    this.pythBaseEndpoint = pythBaseEndpoint
    this.schema = priceSchema
    loopInterval(async () => {
      if (!logger.hasBeenInitializedValue) {
        return
      }
      this.streamAssetPrices()
    }, this.retryInterval)

    this.addCallback(this.updateLastUpdate.bind(this))
  }

  public get lastUpdateTime(): number {
    return this._lastUpdateTime
  }

  protected set lastUpdateTime(timestamp: number) {
    this._lastUpdateTime = timestamp
  }

  private streamAssetPrices = async () => {
    const parsedUrl = z.url().safeParse(this.generateStreamUrl())
    if (!parsedUrl.success) {
      return
    }

    logger.debug('Price Watcher: Stream asset prices', {
      parsedUrl: parsedUrl.data,
    })

    const [err, res] = await reliableFetchJson(
      this.schema,
      new Request(parsedUrl.data),
    )

    if (err) {
      logger.extractorWarning(
        `${this.logPrefix} Response body is not streamable`,
        err,
      )

      return
    }
    await this.processCallbacks(res)
  }

  async processCallbacks(cbParam: z.infer<T>) {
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

  public addCallback(cb: CallbackType<z.infer<T>, cbReturn>) {
    this.callbacks.push(cb)
  }

  public removeCallback(cb: CallbackType<z.infer<T>, cbReturn>) {
    const index = this.callbacks.indexOf(cb)
    if (index !== -1) {
      this.callbacks.splice(index, 1)
    }
  }

  public setRetryInterval(retryInterval: number) {
    this.retryInterval = retryInterval
  }
}
