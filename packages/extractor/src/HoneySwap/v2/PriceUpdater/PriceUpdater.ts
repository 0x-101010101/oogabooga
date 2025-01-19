import { logger } from '@oogabooga/core/logger'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { Abi, Address, Hex } from 'viem'
import { get } from '../../../Utils'
import { HoneyV2FactoryFunctions } from '../HoneySwapV2.abi'
import type { PriceRes } from './types'

const PYTH_STREAM_URL = 'https://hermes.pyth.network/v2/updates/price'

export class PriceUpdater<TAbi extends Abi> {
  public readonly assetPriceMap: Map<Address, number> = new Map()
  public readonly assetWeightMap: Map<Address, bigint> = new Map()
  public readonly assetCollateralMap: Map<Address, boolean> = new Map()
  public readonly contractAddress: Address
  public readonly contractAbi: TAbi

  public multiCallAggregator: MultiCallAggregator
  public registeredAssets: Address[] = []
  public logFilter: LogFilter2
  public streamUrl: string
  public unWatchBlocks?: () => void

  private isInitialised = false

  constructor(
    logFilter: LogFilter2,
    multiCallAggregator: MultiCallAggregator,
    contractAddress: Address,
    contractAbi: TAbi,
  ) {
    this.logFilter = logFilter
    this.multiCallAggregator = multiCallAggregator
    this.contractAddress = contractAddress
    this.contractAbi = contractAbi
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
    this.streamAssetPrices()
    this.unWatchBlocks = this.logFilter.addBlockFilter(async () => {
      this.updateAssetWeights()
    })
    this.isInitialised = true
  }

  private updateAssetWeights = async () => {
    try {
      if (!this.isInitialised) {
        throw new Error('price updater not initialized')
      }
      const weights = (await this.multiCallAggregator.client.readContract({
        address: this.contractAddress,
        abi: this.contractAbi as Abi,
        functionName: HoneyV2FactoryFunctions.GET_WEIGHTS,
      })) as bigint[]

      weights.forEach((weight: bigint, i: number) => {
        const assets = this.registeredAssets
        this.assetWeightMap.set(assets[i], weight)
        logger.info(`Updated Weights: ${assets[i]}: ${weight}`)
      })
    } catch (_) {
      logger.extractorWarning('Updated Weights Failed')
    }
  }

  private streamAssetPrices = async () => {
    try {
      if (!this.isInitialised) {
        throw new Error('price updater not initialized')
      }
      const { response } = await get<PriceRes>(`${PYTH_STREAM_URL}/stream`)
      if (!response?.body?.getReader()) throw new Error('Err reading stream')

      const streamReader = response.body.getReader()
      const decoder = new TextDecoder()

      let streamFinished = false
      while (!streamFinished) {
        const { value, done } = await streamReader.read()
        streamFinished = done

        if (!value) continue
        const decodedStream = decoder.decode(value, { stream: true })
        const stream = decodedStream.slice(5, decodedStream.length - 1)

        try {
          const data = JSON.parse(stream) as PriceRes
          for (const { id, price } of data.parsed) {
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
    this.assetPriceMap.forEach((_, asset) => {
      params.append('ids[]', asset)
    })
    return `${PYTH_STREAM_URL}/stream?${params.toString()}`
  }

  public updateAssetCollateral = (asset: Address, collateral: boolean) => {
    if (!this.assetCollateralMap.has(asset)) {
      this.assetCollateralMap.set(asset, collateral)
    }
  }

  public addRegisteredAsset = (asset: Address | Hex) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.registeredAssets.push(asset)
      this.assetCollateralMap.set(asset, false)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public removeRegisteredAsset = (asset: Address | Hex) => {
    if (this.assetPriceMap.has(asset)) {
      this.assetPriceMap.delete(asset)
      this.assetCollateralMap.delete(asset)
      this.registeredAssets = this.registeredAssets.filter(
        (item) => item !== asset,
      )
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public getRegisteredAssets = () => this.registeredAssets

  public stopPriceWatcher = () => {
    if (!this.isInitialised || !this.unWatchBlocks) {
      throw new Error('Price watcher not running')
    }
    this.unWatchBlocks()
    this.isInitialised = false
  }
}
