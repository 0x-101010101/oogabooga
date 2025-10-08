import { useEffect, useMemo } from 'react'
import { useQuoteStream } from '@/app/meta-aggregator/hooks/use-quote-stream'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useTradeDataTokenAmount } from '@/hooks/use-trade-data-token-amount'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'

export const useAggregatorsQuote = () => {
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const form = useSwapFormContext()
  const fromTokenAmount = form.watch('fromTokenAmount')
  const slippage = useOBPersistedStore.use.slippage()
  const { address } = useObConfig()

  const aggregatorsQuote = useOBStore.use.aggregatorsQuote()
  const removeAllAggregatorQuotes = useOBStore.use.removeAllAggregatorQuotes()
  const setAggregatorQuote = useOBStore.use.setAggregatorQuote()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const tokenAmount = useTradeDataTokenAmount(fromTokenAmount)

  const { isConnected, latestQuote } = useQuoteStream({
    chainId: DEFAULT_CHAIN_ID,
    params: {
      tokenIn: fromToken.address,
      tokenOut: toToken.address,
      amount: tokenAmount,
      maxSlippage: String(Number(slippage) * 0.01),
      to: address,
    },
    enabled: !isFrozenTradeData,
  })

  const quoteDataSum = useMemo(
    () =>
      latestQuote?.aggregator
        ? latestQuote.aggregator + latestQuote.timestamp
        : '',
    [latestQuote?.aggregator, latestQuote?.timestamp],
  )
  /** biome-ignore lint/correctness/useExhaustiveDependencies: <no need> */
  useEffect(() => {
    if (isFrozenTradeData) return

    // remove all quotes on disconnected after connected (for changed params)
    if (!isConnected && aggregatorsQuote) {
      removeAllAggregatorQuotes()
    }

    if (quoteDataSum) {
      //todo make less data here. Only needed fields for tradedata
      setAggregatorQuote(latestQuote)
    }
  }, [isConnected, quoteDataSum])
}
