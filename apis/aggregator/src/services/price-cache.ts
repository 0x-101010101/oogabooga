import { CacheService, safeError, safeResult } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { PublicAPI } from '@oogabooga/public-api/types'
import { getAddress, isAddressEqual } from 'viem'
import { CHAIN_ID, PUBLIC_API_URL } from '../config'

const DEFAULT_TTL = 60 * 1000 // 1 minute

type TokenPriceCacheKeys = 'price'
type TokenPriceCacheValues = {
  price: number | null
}

class TokenPriceCache {
  private cache: CacheService<TokenPriceCacheKeys, TokenPriceCacheValues>
  private publicClient: ReturnType<typeof treaty<PublicAPI>>
  private chainId: ChainId

  constructor(publicApiUrl: string, chainId: ChainId) {
    this.cache = new CacheService<TokenPriceCacheKeys, TokenPriceCacheValues>(
      {
        price: {
          ttl: DEFAULT_TTL,
        },
      },
      DEFAULT_TTL,
    )
    this.publicClient = treaty<PublicAPI>(publicApiUrl)
    this.chainId = chainId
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

  async getPrice(tokenAddress: string): Promise<number | null> {
    const normalizedAddress = getAddress(tokenAddress)

    return this.cache.get(
      {
        baseKey: 'price',
        params: { address: normalizedAddress },
      },
      async () => {
        let [err, data] = await this.fetchPrices()

        if (err) {
          logger.error('Error fetching price', err, {
            tokenAddress: normalizedAddress,
            chainId: this.chainId,
          })
          data = []
        }

        const priceData = data?.find((t) =>
          isAddressEqual(getAddress(t.address), normalizedAddress),
        )

        if (!priceData) {
          return null
        }

        return priceData.price
      },
    )
  }

  async preloadTokens(): Promise<void> {
    const [err, data] = await this.fetchPrices()

    if (err) {
      logger.error('Error preloading price', err, {
        chainId: this.chainId,
      })
      return
    }

    for (const token of data) {
      const normalizedAddress = getAddress(token.address)
      await this.cache.get(
        {
          baseKey: 'price',
          params: { address: normalizedAddress },
        },
        async () => token.price,
      )
    }

    logger.info(`Successfully preloaded ${data.length} prices`)
  }
}

export default new TokenPriceCache(PUBLIC_API_URL, CHAIN_ID)
