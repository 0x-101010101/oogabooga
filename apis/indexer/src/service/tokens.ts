import { CHAIN_ID, TOKENS_URL } from '../config.ts'
import type { TokenInfo } from '../types.ts'

export const getTokens = async (): Promise<TokenInfo[]> => {
  const response = await fetch(`${TOKENS_URL}?chainId=${CHAIN_ID}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  return response.json()
}
