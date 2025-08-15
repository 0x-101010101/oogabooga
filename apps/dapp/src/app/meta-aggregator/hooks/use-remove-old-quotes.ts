import { useCallback, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

const TIME_INTERVAL = 15 * 1000

export const useRemoveOldQuotes = () => {
  const removeOldAggregatorQuotes = useOBStore.use.removeOldAggregatorQuotes()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()
  const removeAllAggregatorQuotes = useOBStore.use.removeAllAggregatorQuotes()
  const setIsLoadingTradeData = useOBStore.use.setIsLoadingTradeData()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const slippage = useOBPersistedStore.use.slippage()

  const { address } = useAccount()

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

  // Reset aggregator quotes when form data changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: dependencies are intentionally controlled
  useEffect(() => {
    setIsLoadingTradeData(true)

    const timeout = setTimeout(() => {
      removeAllAggregatorQuotes()
      setIsLoadingTradeData(false)
    }, 500)

    return () => clearTimeout(timeout)
  }, [
    fromToken.address,
    toToken.address,
    fromTokenAmount,
    slippage,
    address,
    removeAllAggregatorQuotes,
    setIsLoadingTradeData,
  ])

  return { removeOldQuotes }
}
