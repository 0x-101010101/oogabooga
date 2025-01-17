import { logger } from '@oogabooga/core/logger'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { Abi, Address, Hex, WatchBlocksReturnType } from 'viem'
import { HoneyV2FactoryFunctions } from '../HoneySwapV2.abi'
import type { Asset, PythPriceResponse } from './types'

const fetchParams = {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json',
  },
}

export class PriceUpdater<TAbi extends Abi> {
  public multiCallAggregator: MultiCallAggregator
  public logFilter: LogFilter2

  public assetPriceMap: Map<Address, { price: number; weight: bigint }>
  public contractAddress: Address
  public contractAbi: TAbi
  public streamUrl: string
  public registeredAssets: Address[]
  public unWatchBlocks?: WatchBlocksReturnType
  public baseEndpoint = 'https://hermes.pyth.network/v2/updates/price/latest'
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
    this.streamUrl = this.generateStreamUrl()
  }

  public init = (registeredAssets: Address[], ids: Hex[]) => {
    if (this.isInitialised) {
      throw new Error('Price Updater Already Initalised')
    }
    this.registeredAssets = registeredAssets

    ids.forEach((id: Address) => {
      const value = { price: 0, weight: 0n }
      this.assetPriceMap.set(id, value)
    })

    this.unWatchBlocks = this.logFilter.client.watchBlocks({
      onBlock: async () => {
        this.streamAssetPrices()
      },
      includeTransactions: false,
    })
    this.isInitialised = true
  }

  private generateStreamUrl = (): string => {
    const params = new URLSearchParams()

    this.assetPriceMap.forEach((_, asset) => {
      params.append('ids[]', asset)
    })
    return `${this.baseEndpoint}?${params.toString()}`
  }

  private streamAssetPrices = async () => {
    try {
      if (!this.isInitialised) {
        throw new Error('price updater not initialized')
      }
      const [weights, priceResponse] = await Promise.all([
        this.callMulticall<bigint[]>(HoneyV2FactoryFunctions.GET_WEIGHTS),
        fetch(this.generateStreamUrl(), fetchParams),
      ])

      const prices = (await priceResponse.json()) as PythPriceResponse
      prices.parsed.forEach((priceData: Asset, index: number) => {
        const price = Number(priceData.price.price)
        const weight = weights[index]

        this.assetPriceMap.set(`${'0x'}${priceData.id}`, { price, weight })
        logger.info(`Updated Prices: ${`${priceData.id}`}: ${price} ${weight}`)
      })
    } catch (_) {
      logger.extractorWarning('Updated Prices: Failed')
    }
  }

  public addRegisteredAsset = (asset: Address) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, { price: 0, weight: 0n })
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public removeRegisteredAsset = (asset: Address) => {
    if (this.assetPriceMap.has(asset)) {
      this.assetPriceMap.delete(asset)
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

  private callMulticall<TReturn>(
    method: HoneyV2FactoryFunctions,
    args?: any[],
  ) {
    return this.multiCallAggregator.client.readContract({
      address: this.contractAddress,
      abi: this.contractAbi as Abi,
      functionName: method,
      args,
    }) as Promise<TReturn>
  }
}
