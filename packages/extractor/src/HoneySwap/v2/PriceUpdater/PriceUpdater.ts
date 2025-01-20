import { logger } from '@oogabooga/core/logger'
import type { HoneySwapPoolV2 } from 'src/HoneySwap/types'
import type { Address, Hex } from 'viem'
import { stream } from '../../../Utils'
import type { PriceRes } from './types'

const PYTH_STREAM_URL = 'https://hermes.pyth.network/v2/updates/price/stream'

export class PriceUpdater {
  public readonly assetPriceMap: Map<Address, number> = new Map()
  public readonly poolMap: Map<string, HoneySwapPoolV2> = new Map()
  public readonly poolToFeedIdMap: Map<Hex, Address> = new Map()

  public registeredAssets: Address[] = []
  public streamUrl: string
  public unWatchBlocks?: () => void

  private isInitialised = false

  constructor() {
    this.streamUrl = this.generateStreamUrl()
  }

  public init = (assetIds?: Hex[]) => {
    if (this.isInitialised) {
      throw new Error('Already Initalised')
    }
    if (assetIds) {
      assetIds.forEach((assetId) => {
        this.assetPriceMap.set(assetId, 0)
      })
    }
    this.isInitialised = true
    this.streamAssetPrices()
  }

  private streamAssetPrices = async () => {
    try {
      if (!this.isInitialised) {
        throw new Error('price updater not initialized')
      }
      const response = await stream(this.generateStreamUrl())
      const streamReader = response?.body?.getReader?.()

      const decoder = new TextDecoder()
      let streamFinished = false

      while (!streamFinished) {
        const { value, done } = await streamReader?.read()!
        streamFinished = done

        if (!value) continue
        const decodedStream = decoder.decode(value, { stream: true })
        const stream = decodedStream.slice(5, decodedStream.length - 1)

        try {
          const data = JSON.parse(stream) as PriceRes
          for (const { id, price } of data.parsed) {
            const asset = this.poolToFeedIdMap.get(`0x${id}` as Hex)
            const pool = this.poolMap.get(asset as Address)

            if (!pool || !asset) continue

            pool?.poolCode.pool.updateFactoryPrices(
              asset as Address,
              Number(price.price),
            )
            this.assetPriceMap.set(`${'0x'}${id}`, Number(price.price))
          }
        } catch (_: any) {}
      }
    } catch (error) {
      logger.extractorWarning(`Updated Prices: Failed ${error}`)
    }
  }

  private generateStreamUrl = (): string => {
    const params = new URLSearchParams()
    this.poolToFeedIdMap.forEach((_, feedId) => {
      params.append('ids[]', feedId)
    })
    return `${PYTH_STREAM_URL}?${params.toString()}`
  }

  public addRegisteredAsset = (asset: Address | Hex) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.registeredAssets.push(asset)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public addFactoryPool = (
    asset: Address | Hex,
    pool: HoneySwapPoolV2,
    id: Hex,
  ) => {
    if (!this.poolMap.has(asset)) {
      this.poolMap.set(asset, pool)
      this.poolToFeedIdMap.set(id, asset)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public stopPriceWatcher = () => {
    if (!this.isInitialised || !this.unWatchBlocks) {
      throw new Error('Price watcher not running')
    }
    this.unWatchBlocks()
    this.isInitialised = false
  }

  public getRegisteredAssets = () => this.registeredAssets
}
