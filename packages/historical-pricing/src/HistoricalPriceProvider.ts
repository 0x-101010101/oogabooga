import {} from '@sushiswap/extractor'
import { ChainId } from 'sushi'
import {
  type PublicClientConfigChainIds,
  publicClientConfig,
} from 'sushi/config'
import { http, type PublicClient, createPublicClient } from 'viem'
import { PriceExtractorClient } from './PriceExtractorClient'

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
  public readonly publicClient: PublicClient

  constructor(
    chainId: PublicClientConfigChainIds,
    extractorServer: string,
    poolUpdateInterval: number,
    requestedPairsUpdateInterval: number,
    rpcUrl: string,
  ) {
    this.publicClient = createPublicClient({
      ...publicClientConfig[chainId],
      transport: http(rpcUrl),
    })

    this.extractorClient = new PriceExtractorClient(
      chainId,
      extractorServer,
      this.publicClient,
      poolUpdateInterval,
      requestedPairsUpdateInterval,
    )
  }

  async start() {
    await this.extractorClient.start()
  }

  get ready() {
    return this.extractorClient.ready
  }
}
