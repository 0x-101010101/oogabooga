import { logger } from '@oogabooga/core/logger'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { Abi, Address, Hex } from 'viem'
import { HoneyV2FactoryFunctions } from '../HoneySwapV2.abi'
import { get } from '../network'
import type { PriceRes } from './types'

export class PriceUpdater<TAbi extends Abi> {
  public multiCallAggregator: MultiCallAggregator
  public logFilter: LogFilter2

  public assetPriceMap: Map<Address, number>
  public assetWeightMap: Map<Address, bigint>
  public assetCollateralMap: Map<Address, boolean>
  public contractAddress: Address
  public contractAbi: TAbi
  public streamUrl: string
  public registeredAssets: Address[]
  public unWatchBlocks?: () => void
  public baseEndpoint = 'https://hermes.pyth.network/v2/updates/price/stream'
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
    this.registeredAssets = []
    this.assetPriceMap = new Map()
    this.assetWeightMap = new Map()
    this.assetCollateralMap = new Map()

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
      const { response } = await get<PriceRes>(this.baseEndpoint)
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
    return `${this.baseEndpoint}?${params.toString()}`
  }

  public updateAssetCollateral = (asset: Address, collateral: boolean) => {
    if (!this.assetCollateralMap.has(asset)) {
      this.assetCollateralMap.set(asset, collateral)
    }
  }

  public addRegisteredAsset = (asset: Address | Hex) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.assetCollateralMap.set(asset, false)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public removeRegisteredAsset = (asset: Address | Hex) => {
    if (this.assetPriceMap.has(asset)) {
      this.assetPriceMap.delete(asset)
      this.assetCollateralMap.delete(asset)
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
}
