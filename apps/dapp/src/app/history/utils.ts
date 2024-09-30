import {
  getSwapEventByTxnHash,
  getSwapEvents,
  getUserSwapEvents,
} from '@/api/subgraph/txn-history'
import type { Route } from '@/api/subgraph/types'
import type { Address, Hash } from 'viem'

export const formatTimestamp = (timestamp: number): string => {
  const date = new Date(timestamp * 1000) // Convert to milliseconds
  const options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }
  return date.toLocaleDateString('en-GB', options).replace(',', '')
}

export async function fetchSwaps(
  limit: number,
  offset = 0,
  address?: Address,
  hash?: Hash,
): Promise<{ rows: Route[]; nextOffset: number | undefined }> {
  let rows: Route[] = []

  if (hash) {
    rows = await getSwapEventByTxnHash(hash, limit, offset)
  } else if (address) {
    rows = await getUserSwapEvents(address, limit, offset)
  } else {
    rows = await getSwapEvents(limit, offset)
  }

  return { rows, nextOffset: rows.length ? offset + 11 : undefined }
}
