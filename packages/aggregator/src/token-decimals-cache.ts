import {
  CacheService,
  type getPublicClient,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { erc20Abi, getAddress, isAddressEqual } from 'viem'

const DEFAULT_TTL = 24 * 60 * 60 * 1000 // 1 day

type TokenDecimalsCacheKeys = 'tokenDecimals'
type TokenDecimalsCacheValues = {
  tokenDecimals: number | null
}

export class TokenDecimalsCache {
  private cache: CacheService<TokenDecimalsCacheKeys, TokenDecimalsCacheValues>
  private tokenListClient: ReturnType<typeof treaty<TokenListAPI>>
  private chainId: ChainId
  private publicClient: ReturnType<typeof getPublicClient>

  constructor(options: {
    tokenListUrl: string
    chainId: ChainId
    publicClient: ReturnType<typeof getPublicClient>
  }) {
    this.cache = new CacheService<
      TokenDecimalsCacheKeys,
      TokenDecimalsCacheValues
    >(
      {
        tokenDecimals: {
          ttl: DEFAULT_TTL,
        },
      },
      DEFAULT_TTL,
    )
    this.tokenListClient = treaty<TokenListAPI>(options.tokenListUrl)
    this.chainId = options.chainId
    this.publicClient = options.publicClient
  }

  private async fetchTokenList() {
    const { data, error } = await this.tokenListClient['token-list'].tokens.get(
      {
        query: { chainId: this.chainId },
      },
    )

    if (error) {
      return safeError(
        new Error(error.value?.message ?? 'Failed to fetch token list'),
      )
    }

    if (!data) {
      return safeError(new Error('No data returned from token list'))
    }

    return safeResult(data)
  }

  async getDecimals(tokenAddress: string): Promise<number | null> {
    const normalizedAddress = getAddress(tokenAddress)

    return this.cache.get(
      {
        baseKey: 'tokenDecimals',
        params: { address: normalizedAddress },
      },
      async () => {
        let [err, data] = await this.fetchTokenList()

        if (err) {
          logger.error('Error fetching token list for decimals', err, {
            tokenAddress: normalizedAddress,
            chainId: this.chainId,
          })
          data = []
        }

        const token = data?.find((t) =>
          isAddressEqual(getAddress(t.address), normalizedAddress),
        )

        if (!token) {
          logger.warning(
            'Token not found in token list, fetching from blockchain',
            {
              tokenAddress: normalizedAddress,
              chainId: this.chainId,
            },
          )

          const [rpcErr, decimals] = await safeReliableTry(async () => {
            const result = await this.publicClient.readContract({
              address: normalizedAddress,
              abi: erc20Abi,
              functionName: 'decimals',
            })
            return Number(result)
          })

          if (rpcErr) {
            logger.error('Failed to fetch decimals from blockchain', rpcErr, {
              tokenAddress: normalizedAddress,
              chainId: this.chainId,
            })
            return null
          }

          logger.info('Successfully fetched decimals from blockchain', {
            tokenAddress: normalizedAddress,
            decimals,
            chainId: this.chainId,
          })

          return decimals
        }

        return token.decimals
      },
    )
  }

  async preloadTokens(): Promise<void> {
    const [err, data] = await this.fetchTokenList()

    if (err) {
      logger.error('Error preloading token decimals', err, {
        chainId: this.chainId,
      })
      return
    }

    for (const token of data) {
      const normalizedAddress = getAddress(token.address)
      await this.cache.get(
        {
          baseKey: 'tokenDecimals',
          params: { address: normalizedAddress },
        },
        async () => token.decimals,
      )
    }

    logger.info(`Successfully preloaded ${data.length} token decimals`)
  }
}
