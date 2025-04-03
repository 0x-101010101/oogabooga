import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useErrorToast } from '@/hooks/use-error-toast'
import useEstimateGasFees from '@/hooks/use-estimate-gas-prices'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useMemo } from 'react'
import { parseUnits } from 'viem'
import { useReadContract } from 'wagmi'

export const useApproveBoogaUsage = () => {
  const {
    address,
    chainId,
    OOGA_REWARDS_ADDRESS,
    OOGA_TOKEN_DETAILS,
    BONDED_OOGA_TOKEN_DETAILS,
  } = useObConfig()

  const { showErrorToast } = useErrorToast()

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useEstimateGasFees(usersGasSpeed)

  const bondForm = useBondFormContext()

  const bOogaAmount = bondForm.watch('bondedTokenAmount')
  const amount = useMemo(
    () => parseUnits(bOogaAmount, OOGA_TOKEN_DETAILS?.decimals ?? 18),
    [bOogaAmount, OOGA_TOKEN_DETAILS],
  )

  const { data: usageData, refetch } = useReadContract({
    address: BONDED_OOGA_TOKEN_DETAILS.address,
    abi: BOOGA_ABI,
    functionName: 'getUsageApproval',
    args: [address!, OOGA_REWARDS_ADDRESS!],
    query: {
      enabled:
        !!address &&
        !!OOGA_REWARDS_ADDRESS &&
        !!chainId &&
        IS_STAKING_AVAILABLE,
    },
  })

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: 'Allocation approval success!',
    onSuccess: refetch,
  })

  const approveUsage = (amount: bigint) => {
    if (BONDED_OOGA_TOKEN_DETAILS.address && OOGA_REWARDS_ADDRESS) {
      writeContract({
        address: BONDED_OOGA_TOKEN_DETAILS.address,
        abi: BOOGA_ABI,
        functionName: 'approveUsage',
        args: [OOGA_REWARDS_ADDRESS, amount],
        maxPriorityFeePerGas: BigInt(gasFees?.maxPriorityFee ?? 0) ?? undefined,
        maxFeePerGas: gasFees?.maxFee
          ? BigInt(gasFees.maxFee) * 10n
          : undefined,
      })
    } else {
      showErrorToast('Can not approve bOoga token on this chain')
    }
  }

  const isSufficientUsageAllowance =
    (usageData ?? Number.MAX_SAFE_INTEGER) >= amount && usageData !== 0n

  return { isSufficientUsageAllowance, approveUsage, isPending, error }
}
