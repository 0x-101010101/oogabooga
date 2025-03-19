import { getFeesGasData } from '@/api/ob-api/ob-api'
import { TRADE_DATA_POLLING_INTERVAL } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import type { GasTiers, IGasFee } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'

interface GasPrices {
  slow: IGasFee
  standard: IGasFee
  fast: IGasFee
  rapid: IGasFee
}

function useEstimateGasFees(): GasPrices | undefined
function useEstimateGasFees(usersGasSpeed: GasTiers): IGasFee | undefined
function useEstimateGasFees(
  usersGasSpeed?: GasTiers,
): IGasFee | GasPrices | undefined {
  const { chainIdKey } = useObConfig()

  const { error, data: gasFees } = useQuery({
    queryKey: ['GasPriceQueryKey', chainIdKey],
    queryFn: () => getFeesGasData(chainIdKey),
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  if (error || !gasFees) return undefined
  return usersGasSpeed ? gasFees.gasPrices[usersGasSpeed] : gasFees.gasPrices
}

export default useEstimateGasFees
