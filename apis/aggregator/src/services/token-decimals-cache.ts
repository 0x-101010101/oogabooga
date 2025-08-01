import {
  CacheService,
  safeError,
  safeReliableTry,
  safeResult,
} from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { erc20Abi, getAddress, isAddressEqual } from 'viem'
import { CHAIN_ID, TOKEN_LIST_URL } from '../config'
import { publicClient } from '../utils'

const DEFAULT_TTL = 24 * 60 * 60 * 1000 // 1 day

type TokenDecimalsCacheKeys = 'tokenDecimals'
type TokenDecimalsCacheValues = {
  tokenDecimals: number | null
}

class TokenDecimalsCache {
  private cache: CacheService<TokenDecimalsCacheKeys, TokenDecimalsCacheValues>
  private tokenListClient: ReturnType<typeof treaty<TokenListAPI>>
  private chainId: ChainId

  constructor(tokenListUrl: string, chainId: ChainId) {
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
    this.tokenListClient = treaty<TokenListAPI>(tokenListUrl)
    this.chainId = chainId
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
          logger.error('Error fetching token list for decimals', {
            error: err,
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
            const result = await publicClient.readContract({
              address: normalizedAddress,
              abi: erc20Abi,
              functionName: 'decimals',
            })
            return Number(result)
          })

          if (rpcErr) {
            logger.error('Failed to fetch decimals from blockchain', {
              error: rpcErr,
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
      logger.error('Error preloading token decimals', {
        error: err,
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

export default new TokenDecimalsCache(TOKEN_LIST_URL, CHAIN_ID)
