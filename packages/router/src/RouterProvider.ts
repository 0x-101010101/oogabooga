import {
  type PublicClientConfigChainIds,
  publicClientConfig,
} from 'sushi/config'
import { http, type PublicClient, createPublicClient } from 'viem'
import { ExtractorClient } from './ExtractorClient'
import { GasPriceProvider } from './GasPriceProvider'

export class RouterProvider {
  gasPriceProvider: GasPriceProvider
  extractorClient: ExtractorClient
  publicClient: PublicClient

  constructor(
    chainId: PublicClientConfigChainIds,
    extractorServer: string,
    poolUpdateInterval: number,
    requestedPairsUpdateInterval: number,
    rpcUrl: string,
    rpcAuthToken: string,
    gasPriceUpdateInterval?: number,
  ) {
    this.extractorClient = new ExtractorClient(
      chainId,
      extractorServer,
      poolUpdateInterval,
      requestedPairsUpdateInterval,
    )

    this.publicClient = createPublicClient({
      ...publicClientConfig[chainId],
      transport: http(rpcUrl, {
        fetchOptions: {
          headers:
            // Only add if mainnet for now
            chainId === 80094
              ? {
                  Authorization: `Bearer ${rpcAuthToken}`,
                }
              : {},
        },
      }),
    })

    this.gasPriceProvider = new GasPriceProvider(
      this.publicClient,
      gasPriceUpdateInterval,
    )
  }

  async start() {
    await this.gasPriceProvider.start()
    await this.extractorClient.start()
  }

  async stop() {
    this.gasPriceProvider.stop()
    // TODO: stop extractorClient too
  }

  get ready() {
    return this.extractorClient.ready && this.gasPriceProvider.ready
  }
}
