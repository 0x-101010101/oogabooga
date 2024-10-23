import {
  getSwapEventByTxnHash,
  getSwapEvents,
  getUserSwapEvents,
} from '@/api/ob-api/ob-api'
import type { TransactionHistoryItem } from '@/api/ob-api/types'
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
  size: number,
  page = 0,
  address?: Address,
  hash?: Hash,
): Promise<{ rows: TransactionHistoryItem[]; nextPage: number | null }> {
  let rows: TransactionHistoryItem[] = []

  if (hash) {
    rows = await getSwapEventByTxnHash(page, size, hash)
  } else if (address) {
    rows = await getUserSwapEvents(page, size, address)
  } else {
    rows = await getSwapEvents(page, size)
  }

  const hasNextPage = rows.length === size

  return {
    rows,
    nextPage: hasNextPage ? page + 1 : null,
  }
}
