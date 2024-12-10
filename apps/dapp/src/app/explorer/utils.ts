import {
  getSwapEventByTxnHash,
  getSwapEvents,
  getUserSwapEvents,
} from '@/api/ob-api/ob-api'
import type { TransactionHistoryItem } from '@/api/ob-api/types'
import moment from 'moment-timezone'
import type { Address, Hash } from 'viem'

export const formatTimestamp = (timestamp: number): string => {
  return moment
    .unix(timestamp)
    .tz(moment.tz.guess())
    .format('DD MMM YYYY HH:mm:ss [(]z [UTC)]')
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
