import { useCallback, useEffect } from 'react'
import { useOBStore } from '@/store/store'

const TIME_INTERVAL = 15 * 1000

export const useRemoveOldQuotes = () => {
  const removeOldAggregatorQuotes = useOBStore.use.removeOldAggregatorQuotes()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const removeOldQuotes = useCallback(() => {
    const timeAgo = Date.now() - TIME_INTERVAL
    removeOldAggregatorQuotes(timeAgo)
  }, [removeOldAggregatorQuotes])

  useEffect(() => {
    if (isFrozenTradeData) {
      return // Don't start interval when trade data is frozen
    }

    const interval = setInterval(removeOldQuotes, TIME_INTERVAL)

    return () => clearInterval(interval)
  }, [removeOldQuotes, isFrozenTradeData])

  return { removeOldQuotes }
}
