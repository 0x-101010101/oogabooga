import { logger } from '@oogabooga/utils'
import type { Address } from 'viem'
import { CHAIN_ID, ROUTER_URL } from '../config'

export const getPrices = async (): Promise<Record<Address, number>> => {
  const response = await fetch(`${ROUTER_URL}/price/v1/${CHAIN_ID}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    logger.error(`Failed to fetch prices: ${response.statusText}`)
    return {}
  }

  return response.json() as Promise<Record<`0x${string}`, number>>
}
