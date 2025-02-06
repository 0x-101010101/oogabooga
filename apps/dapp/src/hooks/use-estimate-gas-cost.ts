import { useBeraPrice } from '@/hooks/use-bera-price'
import type { FormattedTradeData } from '@/lib/swap'
import { useMemo, useState } from 'react'
import { formatEther } from 'viem'
import { useGasPrice } from 'wagmi'

export const useEstimateGasCost = (
  _tradeData: FormattedTradeData,
  gasCost?: bigint,
) => {
  // const swapForm = useSwapFormContext()
  // const slippage = swapForm.watch('slippage')
  // const { address, chainId } = useObConfig()

  const [isHighFluctuation, _setIsHighFluctuation] = useState(false)

  // const {
  //   data: estimatedGasAmount,
  //   isFetching: isEstimatedGasAmountFetching,
  //   error: estimateGasError,
  // } = useEstimateGas({
  //   ...(tradeData?.hasExecutionArgs && getTxnDataWithMinMinOutput(tradeData)),
  //   account: address,
  //   chainId,
  //   query: {
  //     enabled: !!address && !!tradeData,
  //   },
  // })

  // useEffect(() => {
  //   if (
  //     estimateGasError ||
  //     (isHighFluctuation && isEstimatedGasAmountFetching)
  //   ) {
  //     if (estimateGasError instanceof EstimateGasExecutionError) {
  //       const errorData = (estimateGasError as any)?.cause?.cause?.cause
  //         ?.data as Hex

  //       const { errorName } = decodeRouterError(errorData)

  //       if (errorName === 'SlippageExceeded' && slippage <= 0.1)
  //         setIsHighFluctuation(true)
  //     }
  //   } else {
  //     setIsHighFluctuation(false)
  //   }
  // }, [
  //   estimateGasError,
  //   slippage,
  //   isEstimatedGasAmountFetching,
  //   isHighFluctuation,
  // ])

  const {
    data: gasPrice,
    isFetching: isGasCostFetching,
    error: gasPriceFetchingError,
  } = useGasPrice()

  const errors = useMemo(
    () =>
      [gasPriceFetchingError].flatMap((item) => (item === null ? [] : [item])),
    [gasPriceFetchingError],
  )

  const { beraPrice, isFetching: isBeraPriceFetching } = useBeraPrice()

  const estimatedGasCost = useMemo(() => {
    if (gasCost && gasPrice && beraPrice) {
      return Number.parseFloat(formatEther(gasCost * gasPrice)) * beraPrice
    }
  }, [gasCost, gasPrice, beraPrice])

  return {
    estimatedGasCost,
    estimatedGasAmount: gasCost ? gasCost + (gasCost * 11n) / 10n : undefined,
    // isFetching:
    //   isGasCostFetching || isBeraPriceFetching || isEstimatedGasAmountFetching,
    isFetching: isGasCostFetching || isBeraPriceFetching,
    errors,
    isHighFluctuation,
    isTransactionPreparing: false,
  }
}
