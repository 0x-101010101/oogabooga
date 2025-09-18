import {
  AddressMap,
  loopInterval,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { PublicAPI } from '@oogabooga/public-api/types'
import { getAddress } from 'viem'

const DEFAULT_FETCH_INTERVAL = 60 * 1000

export class TokenPriceWatcher {
  private cache: AddressMap<number | null>
  private publicClient: ReturnType<typeof treaty<PublicAPI>>
  private chainId: ChainId

  constructor(options: {
    publicApiUrl: string
    chainId: ChainId
  }) {
    this.cache = new AddressMap<number | null>()
    this.publicClient = treaty<PublicAPI>(options.publicApiUrl)
    this.chainId = options.chainId

    loopInterval(async () => {
      await this.refreshTokenPrices()
    }, DEFAULT_FETCH_INTERVAL)
  }

  private async fetchPrices() {
    const { data, error } = await this.publicClient['v1'].prices.get({
      query: { currency: 'USD' },
    })

    if (error) {
      return safeError(
        new Error(error.value?.message ?? 'Failed to fetch price'),
      )
    }

    if (!data) {
      return safeError(new Error('No price data returned from public API'))
    }

    return safeResult(data)
  }

  getPrice(tokenAddress: string): number | null {
    const normalizedAddress = getAddress(tokenAddress)
    return this.cache.get(normalizedAddress) ?? null
  }

  async refreshTokenPrices(): Promise<void> {
    const [err, data] = await this.fetchPrices()

    if (err) {
      logger.error('Error preloading price', err, {
        chainId: this.chainId,
      })
      return
    }

    for (const token of data) {
      const normalizedAddress = getAddress(token.address)
      this.cache.set(normalizedAddress, token.price)
    }
  }
}
