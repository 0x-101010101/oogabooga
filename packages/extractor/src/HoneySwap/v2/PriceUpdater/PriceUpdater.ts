import { logger } from '@oogabooga/core/logger'
import type { LogFilter2 } from 'src/LogFilter2'
import type { MultiCallAggregator } from 'src/MulticallAggregator'
import type { Abi, Address, PublicClient } from 'viem'
import { AddressToPriceId } from './priceIds'

export class PriceUpdater<TAbi extends Abi> {
  public client: PublicClient
  public multiCallAggregator: MultiCallAggregator
  public logFilter: LogFilter2

  public assetPriceMap: Map<Address, number>
  public contractAddress: Address
  public contractAbi: TAbi
  public streamUrl: string
  public registeredAssets: Address[]
  public baseEndpoint = 'https://hermes.pyth.network/v2/updates/price/latest'
  private isInitialised = false

  constructor(
    client: PublicClient,
    logFilter: LogFilter2,
    multiCallAggregator: MultiCallAggregator,
    contractAddress: Address,
    contractAbi: TAbi,
  ) {
    this.client = client
    this.logFilter = logFilter
    this.multiCallAggregator = multiCallAggregator
    this.contractAddress = contractAddress
    this.contractAbi = contractAbi
    this.registeredAssets = []
    this.assetPriceMap = new Map()

    this.streamUrl = this.generateStreamUrl()
    logFilter.client.watchBlocks({
      onBlock: async () => {
        this.streamAssetPrices()
      },
    })
  }

  public init = (registeredAssets: Address[]) => {
    if (this.isInitialised) {
      throw new Error('Price Updater Already Initalised')
    }
    this.registeredAssets = registeredAssets
    this.registeredAssets.forEach((a) => {
      this.assetPriceMap.set(AddressToPriceId[a], 0)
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
      const fullUrl = this.generateStreamUrl()
      const resp = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      if (!resp.ok) throw new Error(`HTTP error! Status: ${resp.status}`)
      const prices = (await resp.json()) as any

      prices.parsed.forEach((p: any) => {
        this.assetPriceMap.set(`${'0x'}${p.id}`, p.price.price)
        logger.info(`Updated Prices: ${`${'0x'}${p.id}`}: ${p.price.price}`)
      })
    } catch (_) {
      logger.extractorWarning('Updated Prices: Failed to query asset prices')
    }
  }

  public addRegisteredAsset = (asset: Address) => {
    if (!this.assetPriceMap.has(asset)) {
      this.assetPriceMap.set(asset, 0)
      this.streamUrl = this.generateStreamUrl()
    }
  }

  public removeRegisteredAsset = (asset: Address) => {
    if (this.assetPriceMap.has(asset)) {
      this.assetPriceMap.delete(asset)
      this.streamUrl = this.generateStreamUrl()
    }
  }
}
