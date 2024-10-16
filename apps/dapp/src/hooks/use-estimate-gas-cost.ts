import { useBeraPrice } from '@/hooks/use-bera-price'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { decodeRouterError } from '@/lib/utils'
import { useEffect, useMemo, useState } from 'react'
import {
  type Address,
  EstimateGasExecutionError,
  type Hex,
  formatEther,
} from 'viem'
import { useAccount, useEstimateGas, useGasPrice } from 'wagmi'

export const useEstimateGasCost = (txn?: {
  to?: Address
  data?: `0x${string}`
  value?: bigint
  //if native coin we're working with value
}) => {
  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')
  const account = useAccount()

  const [isHighFluctuation, setIsHighFluctuation] = useState(false)

  const {
    data: estimatedGasAmount,
    isFetching: isEstimatedGasAmountFetching,
    error: estimateGasError,
  } = useEstimateGas({
    ...txn,
    account: account.address,
    query: {
      enabled: !!account.address && !!txn,
    },
  })

  useEffect(() => {
    if (
      estimateGasError ||
      (isHighFluctuation && isEstimatedGasAmountFetching)
    ) {
      if (estimateGasError instanceof EstimateGasExecutionError) {
        const errorData = (estimateGasError as any).cause?.cause?.cause
          ?.data as Hex

        const { errorName } = decodeRouterError(errorData)

        if (errorName === 'SlippageExceeded' && slippage <= 0.1) {
          setIsHighFluctuation(true)
        }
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

  const estimatedGasCost = useMemo(
    () =>
      estimatedGasAmount && gasPrice && beraPrice
        ? Number.parseFloat(formatEther(estimatedGasAmount * gasPrice)) *
          beraPrice
        : undefined,
    [estimatedGasAmount, gasPrice, beraPrice],
  )

  return {
    estimatedGasCost,
    estimatedGasAmount,
    isFetching:
      isGasCostFetching || isBeraPriceFetching || isEstimatedGasAmountFetching,
    errors,
    isHighFluctuation,
  }
}
