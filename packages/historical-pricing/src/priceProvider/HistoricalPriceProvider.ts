import { ExtractorClient } from '@oogabooga/router'
import { LogFilter2, LogFilterType } from '@sushiswap/extractor'
import {
  type PublicClientConfigChainIds,
  publicClientConfig,
} from 'sushi/config'
import { type PublicClient, createPublicClient, webSocket } from 'viem'

export class HistoricalPriceProvider {
  public readonly extractorClient: ExtractorClient
  public readonly publicClient: PublicClient
  public readonly logFilter: LogFilter2

  constructor(
    chainId: PublicClientConfigChainIds,
    extractorServer: string,
    poolUpdateInterval: number,
    requestedPairsUpdateInterval: number,
    rpcUrl: string,
  ) {
    this.publicClient = createPublicClient({
      ...publicClientConfig[chainId],
      transport: webSocket(rpcUrl),
    } as any) as PublicClient

    this.logFilter = new LogFilter2(
      this.publicClient as any,
      50,
      LogFilterType.OneCall,
      false,
    )
    this.extractorClient = new ExtractorClient(
      chainId,
      extractorServer,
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
