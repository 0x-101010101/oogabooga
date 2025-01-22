import { useBeraPrice } from '@/hooks/use-bera-price'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { type FormattedTradeData, getTxnDataWithMinMinOutput } from '@/lib/swap'
import { decodeRouterError } from '@/lib/utils'
import { useEffect, useMemo, useState } from 'react'
import { EstimateGasExecutionError, type Hex, formatEther } from 'viem'
import { useEstimateGas, useGasPrice } from 'wagmi'

export const useEstimateGasCost = (
  tradeData: FormattedTradeData,
  isTradingCompetition?: boolean,
) => {
  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')
  const { address, chainId } = useObConfig()

  const [isHighFluctuation, setIsHighFluctuation] = useState(false)

  const {
    data: estimatedGasAmount,
    isFetching: isEstimatedGasAmountFetching,
    error: estimateGasError,
  } = useEstimateGas({
    ...(tradeData?.hasExecutionArgs &&
      getTxnDataWithMinMinOutput(tradeData, isTradingCompetition)),
    account: address,
    chainId,
    query: {
      enabled: !!address && !!tradeData,
    },
  })

  useEffect(() => {
    if (
      estimateGasError ||
      (isHighFluctuation && isEstimatedGasAmountFetching)
    ) {
      if (estimateGasError instanceof EstimateGasExecutionError) {
        const errorData = (estimateGasError as any)?.cause?.cause?.cause
          ?.data as Hex

        const { errorName } = decodeRouterError(errorData)

        if (errorName === 'SlippageExceeded' && slippage <= 0.1)
          setIsHighFluctuation(true)
      }
    } else {
      setIsHighFluctuation(false)
    }
  }, [
    estimateGasError,
    slippage,
    isEstimatedGasAmountFetching,
    isHighFluctuation,
  ])

  const {
    data: gasPrice,
    isFetching: isGasCostFetching,
    error: gasPriceFetchingError,
  } = useGasPrice()

  const errors = useMemo(
    () =>
      [gasPriceFetchingError, estimateGasError].flatMap((item) =>
        item === null ? [] : [item],
      ),
    [gasPriceFetchingError, estimateGasError],
  )

  const { beraPrice, isFetching: isBeraPriceFetching } = useBeraPrice()

  const estimatedGasCost = useMemo(() => {
    if (estimatedGasAmount && gasPrice && beraPrice) {
      return (
        Number.parseFloat(formatEther(estimatedGasAmount * gasPrice)) *
        beraPrice
      )
    }
  }, [estimatedGasAmount, gasPrice, beraPrice])

  return {
    estimatedGasCost,
    estimatedGasAmount: estimatedGasAmount
      ? estimatedGasAmount + (estimatedGasAmount * 11n) / 10n
      : undefined,
    isFetching:
      isGasCostFetching || isBeraPriceFetching || isEstimatedGasAmountFetching,
    errors,
    isHighFluctuation,
    isTransactionPreparing: isEstimatedGasAmountFetching,
  }
}
