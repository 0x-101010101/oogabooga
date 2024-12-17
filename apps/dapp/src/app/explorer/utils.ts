import {
  getSwapEventByTxnHash,
  getSwapEvents,
  getUserSwapEvents,
} from '@/api/ob-api/ob-api'
import type { TransactionHistoryItem } from '@/api/ob-api/types'
import type { SupportedChainIds } from '@/config/env'
import moment from 'moment-timezone'
import type { Address, Hash } from 'viem'

export const formatTimestamp = (timestamp: number): string => {
  return moment
    .unix(timestamp)
    .tz(moment.tz.guess())
    .format('DD MMM YYYY HH:mm:ss')
}

export const getCurrentTimezoneString = (): string => {
  return moment.tz(moment.tz.guess()).format(' [(]z [UTC)]')
}

export async function fetchSwaps(
  chainId: SupportedChainIds,
  size: number,
  page = 0,
  address?: Address,
  hash?: Hash,
): Promise<{ rows: TransactionHistoryItem[]; nextPage: number | null }> {
  let rows: TransactionHistoryItem[] = []

  if (hash) {
    rows = await getSwapEventByTxnHash(chainId, page, size, hash)
  } else if (address) {
    rows = await getUserSwapEvents(chainId, page, size, address)
  } else {
    rows = await getSwapEvents(chainId, page, size)
  }

  const hasNextPage = rows.length === size

  return {
    rows,
    nextPage: hasNextPage ? page + 1 : null,
  }
}
