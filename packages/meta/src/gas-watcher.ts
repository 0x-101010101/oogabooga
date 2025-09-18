import { loopInterval, safeTimeoutPromise } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { GasAPI } from '@oogabooga/gas-api/types'
import type { ChainId } from '@oogabooga/graph/chain'

const DEFAULT_FETCH_INTERVAL = 10 * 1000 // 10 seconds

export const getGasAPIClient = (url: string) => treaty<GasAPI>(url)

export type GasAPIClient = ReturnType<typeof getGasAPIClient>

export const GAS_FETCH_TIMEOUT = 1500 // 1.5 second

export class GasWatcher {
  private cachedGasPrice: bigint | null = null
  private gasApiClient: GasAPIClient
  private chainId: ChainId

  constructor(options: {
    gasApiUrl: string
    chainId: ChainId
  }) {
    this.cachedGasPrice = null
    this.gasApiClient = getGasAPIClient(options.gasApiUrl)
    this.chainId = options.chainId

    loopInterval(async () => {
      await this.refreshGasPrice()
    }, DEFAULT_FETCH_INTERVAL)
  }

  private async refreshGasPrice() {
    const [errGas, respGas] = await safeTimeoutPromise(
      this.gasApiClient.gas['gas-price'].get({
        query: {
          chainId: this.chainId,
        },
      }),
      GAS_FETCH_TIMEOUT,
    )

    if (errGas || respGas.status !== 200) {
      logger.error('Error refreshing gas price', errGas, {
        chainId: this.chainId,
      })
      return
    }

    this.cachedGasPrice = respGas.data?.gasPrice ?? null
  }

  getGasPrice(): bigint | null {
    return this.cachedGasPrice
  }
}
