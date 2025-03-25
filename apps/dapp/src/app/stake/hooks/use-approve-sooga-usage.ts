import { useErrorToast } from '@/hooks/use-error-toast'
import useEstimateGasFees from '@/hooks/use-estimate-gas-prices'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useMemo } from 'react'
import { parseUnits } from 'viem'
import { useReadContract } from 'wagmi'

export const useApproveSoogaUsage = () => {
  const {
    address,
    chainId,
    SOOGA_TOKEN_ADDRESS,
    OOGA_REWARDS_ADDRESS,
    OOGA_TOKEN_DETAILS,
  } = useObConfig()

  const { showErrorToast } = useErrorToast()

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useEstimateGasFees(usersGasSpeed)

  const stakeForm = useStakeFormContext()

  const sOogaAmount = stakeForm.watch('stakedTokenAmount')
  const amount = useMemo(
    () => parseUnits(sOogaAmount, OOGA_TOKEN_DETAILS?.decimals ?? 18),
    [sOogaAmount, OOGA_TOKEN_DETAILS],
  )

  const { data: usageData, refetch } = useReadContract({
    address: SOOGA_TOKEN_ADDRESS,
    abi: SOOGA_ABI,
    functionName: 'getUsageApproval',
    args: [address!, OOGA_REWARDS_ADDRESS!],
    query: {
      enabled: !!address && !!OOGA_REWARDS_ADDRESS && !!chainId,
    },
  })

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: 'Allocation approval success!',
    onSuccess: refetch,
  })

  const approveUsage = (amount: bigint) => {
    if (SOOGA_TOKEN_ADDRESS && OOGA_REWARDS_ADDRESS) {
      writeContract({
        address: SOOGA_TOKEN_ADDRESS,
        abi: SOOGA_ABI,
        functionName: 'approveUsage',
        args: [OOGA_REWARDS_ADDRESS, amount],
        maxPriorityFeePerGas: BigInt(gasFees?.maxPriorityFee ?? 0) ?? undefined,
        maxFeePerGas: gasFees?.maxFee
          ? BigInt(gasFees.maxFee) * 10n
          : undefined,
      })
    } else {
      showErrorToast('Can not approve sOoga token on this chain')
    }
  }

  const isSufficientUsageAllowance =
    (usageData ?? Number.MAX_SAFE_INTEGER) >= amount && usageData !== 0n

  return { isSufficientUsageAllowance, approveUsage, isPending, error }
}
