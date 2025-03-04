import { useObConfig } from '@/hooks/use-ob-config'
import { useOBPersistedStore } from '@/store/persisted-store'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useMemo } from 'react'
import useGasFeeHistory from './use-fee-history'

const useEstimateGasFees = () => {
  const { chainId } = useObConfig()
  const { data: historyInfo } = useGasFeeHistory()
  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()

  return useMemo(() => {
    if (!historyInfo || !chainId) return undefined
    const { baseFeePerGas, feeHistory } = historyInfo
    const [error, gasFees] = Eip1559GasEstimator.estimateGasFees({
      chainId,
      tier: usersGasSpeed,
      baseFeePerGas,
      feeHistory,
    })
    return error ? undefined : gasFees.gasPrice
  }, [historyInfo, chainId, usersGasSpeed])
}

export default useEstimateGasFees
