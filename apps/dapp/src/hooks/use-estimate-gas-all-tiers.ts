import { useObConfig } from '@/hooks/use-ob-config'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useMemo } from 'react'
import useGasFeeHistory from './use-fee-history'

const useEstimateGasFeesAllTiers = () => {
  const { chainId } = useObConfig()
  const { data: historyInfo } = useGasFeeHistory()

  return useMemo(() => {
    if (!historyInfo || !chainId) return undefined
    const { baseFeePerGas, feeHistory } = historyInfo
    const [error, gasFees] = Eip1559GasEstimator.estimateGasFeeAllTiers({
      chainId,
      baseFeePerGas,
      feeHistory,
    })
    if (error) return undefined
    return gasFees.gasPrices
  }, [historyInfo, chainId])
}

export default useEstimateGasFeesAllTiers
