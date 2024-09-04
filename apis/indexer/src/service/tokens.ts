import { logger } from '@oogabooga/utils'
import { CHAIN_ID, TOKENS_URL } from '../config'
import type { TokenInfo } from '../types'

export const getTokens = async (): Promise<TokenInfo[]> => {
  const response = await fetch(`${TOKENS_URL}?chainId=${CHAIN_ID}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    logger.error(`Failed to fetch tokens: ${response.statusText}`)
    return []
  }

  return response.json() as Promise<TokenInfo[]>
}
