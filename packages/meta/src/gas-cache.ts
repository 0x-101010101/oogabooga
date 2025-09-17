import {
  CacheService,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { GasAPI } from '@oogabooga/gas-api/types'
import type { ChainId } from '@oogabooga/graph/chain'

const DEFAULT_TTL = 10 * 1000 // 10 seconds

type GasCacheKeys = 'gasPrice'
type GasCacheValues = {
  gasPrice: bigint | null
}

export const getGasAPIClient = (url: string) => treaty<GasAPI>(url)

export type GasAPIClient = ReturnType<typeof getGasAPIClient>

export const GAS_FETCH_TIMEOUT = 1500 // 1.5 second

export class GasCache {
  private cache: CacheService<GasCacheKeys, GasCacheValues>
  private gasApiClient: GasAPIClient
  private chainId: ChainId

  constructor(options: {
    gasApiUrl: string
    chainId: ChainId
  }) {
    this.cache = new CacheService<GasCacheKeys, GasCacheValues>(
      {
        gasPrice: {
          ttl: DEFAULT_TTL,
        },
      },
      DEFAULT_TTL,
    )
    this.gasApiClient = getGasAPIClient(options.gasApiUrl)
    this.chainId = options.chainId
  }

  private async fetchGas() {
    const [errGas, respGas] = await safeTimeoutPromise(
      this.gasApiClient.gas['gas-price'].get({
        query: {
          chainId: this.chainId,
        },
      }),
      GAS_FETCH_TIMEOUT,
    )

    if (errGas) {
      return safeError(
        new Error(`No gas data returned from gas API, ${errGas?.message}`),
      )
    }
    if (respGas.status !== 200) {
      return safeError(
        new Error(`No gas data returned from gas API, ${respGas}`),
      )
    }

    return safeResult(respGas.data?.gasPrice)
  }

  async getGasPrice(): Promise<bigint | null> {
    return this.cache.get(
      {
        baseKey: 'gasPrice',
        params: { chainId: this.chainId },
      },
      async () => {
        const [err, data] = await this.fetchGas()

        if (err) {
          logger.error('Error fetching gas', err, {
            chainId: this.chainId,
          })
        }

        return data ?? null
      },
    )
  }
}
