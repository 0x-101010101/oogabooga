import { ChainId } from 'sushi'
import {
  type PublicClientConfigChainIds,
  publicClientConfig,
} from 'sushi/config'
import { http, type PublicClient, createPublicClient } from 'viem'
import { PriceExtractorClient } from './PriceExtractorClient'
import { PriceProvider } from './PriceProvider'

export const ROUTER_CONFIG: Record<number, Record<string, any>> = {
  [ChainId.BERACHAIN_ARTIO]: {
    experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
    checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  },
  [ChainId.BERACHAIN_BARTIO]: {
    experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
    checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  },
  [ChainId.BERACHAIN_CARTIO]: {
    experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
    checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  },
}

export class HistoricalPriceProvider {
  public readonly extractorClient: PriceExtractorClient
  public readonly priceProvider: PriceProvider
  public readonly publicClient: PublicClient

  constructor(
    chainId: PublicClientConfigChainIds,
    extractorServer: string,
    poolUpdateInterval: number,
    requestedPairsUpdateInterval: number,
    rpcUrl: string,
  ) {
    this.extractorClient = new PriceExtractorClient(
      chainId,
      extractorServer,
      poolUpdateInterval,
      requestedPairsUpdateInterval,
    )

    this.publicClient = createPublicClient({
      ...publicClientConfig[chainId],
      transport: http(rpcUrl),
    })

    this.priceProvider = new PriceProvider(
      this.extractorClient,
      ROUTER_CONFIG[chainId],
    )
  }

  async start() {
    await this.extractorClient.start()
  }

  get ready() {
    return this.extractorClient.ready
  }
}
