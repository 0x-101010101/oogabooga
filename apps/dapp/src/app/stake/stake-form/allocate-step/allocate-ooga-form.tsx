import { STAKE_FORM_STEPS } from '@/app/stake/constant'
import { useApproveSoogaUsage } from '@/app/stake/hooks/use-approve-sooga-usage'
import { useSoogaAllocation } from '@/app/stake/hooks/use-sooga-allocation'
import StakeFormFields from '@/app/stake/stake-form/stake-form-fields'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { CONFIG } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import { useConnectedAccount } from '@/hooks/use-connected-account'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import {
  MAX_UINT256_MINUS_ONE,
  OOGA_TOKEN_DETAILS,
  STAKED_OOGA_TOKEN_DETAILS,
} from '@/lib/constants'
import { useEffect, useMemo } from 'react'
import { formatUnits, parseUnits } from 'viem'

type AllocateOogaFormContentProps = {
  onSuccess?: () => void
  type: 'allocate' | 'unAllocate'
}

const AllocateOogaForm = ({
  onSuccess,
  type,
}: AllocateOogaFormContentProps) => {
  const { isConnected } = useConnectedAccount()
  const stakeForm = useStakeFormContext()
  const tokenAmount = stakeForm.watch('stakedTokenAmount')

  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  })

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500)

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS.decimals),
    [debouncedTokenAmount],
  )

  const {
    isSufficientAllowance,
    requestAllowance,
    isPending: isPendingAllowance,
  } = useAllowance({
    token: STAKED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: CONFIG.SOOGA_TOKEN_ADDRESS,
  })

  const {
    isSufficientUsageAllowance,
    approveUsage,
    isPending: isUsageAllowancePending,
  } = useApproveSoogaUsage()

  const {
    allocate,
    isPending: isAllocationPending,
    allocationData,
  } = useSoogaAllocation({
    isAllocation: type === 'allocate',
    onSuccess,
  })

  const isLoading = useMemo(
    () => isAllocationPending || isPendingAllowance || isUsageAllowancePending,
    [isAllocationPending, isPendingAllowance, isUsageAllowancePending],
  )

  const stakeButtonText = useMemo(() => {
    if (type === 'allocate') {
      if (!isSufficientAllowance) return 'Approve token'

      if (!isSufficientUsageAllowance) return 'Approve allocation'

      return 'Allocate'
    } else if (type === 'unAllocate') {
      return 'Deallocate'
    }
  }, [isSufficientAllowance, isSufficientUsageAllowance, type])

  const debouncedStakeButtonText = useDebouncedValue(stakeButtonText, 700)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (type === 'unAllocate') return

    if (debouncedStakeButtonText === 'Approve token')
      stakeForm.setValue('stakeFormSubStep', STAKE_FORM_STEPS[1].subSteps?.[0]!)

    if (debouncedStakeButtonText === 'Approve allocation')
      stakeForm.setValue('stakeFormSubStep', STAKE_FORM_STEPS[1].subSteps?.[1]!)

    if (debouncedStakeButtonText === 'Allocate')
      stakeForm.setValue('stakeFormSubStep', STAKE_FORM_STEPS[1].subSteps?.[2]!)
  }, [debouncedStakeButtonText, type])

  const onAllocationSubmit = () => {
    if (type === 'allocate') {
      if (!isSufficientAllowance) {
        requestAllowance()
        return
      }

      if (!isSufficientUsageAllowance) {
        approveUsage(MAX_UINT256_MINUS_ONE)
        return
      }

      allocate(bigIntTokenAmount)
    } else if (type === 'unAllocate') {
      allocate(bigIntTokenAmount)
    }
  }

  const isAllocationButtonDisabled =
    !tokenAmount ||
    tokenAmount === '0' ||
    tokenAmount === '' ||
    Number(tokenAmount) >
      Number(
        type === 'allocate'
          ? formatUnits(
              sOogaBalance?.value ?? 0n,
              STAKED_OOGA_TOKEN_DETAILS.decimals,
            )
          : formatUnits(
              allocationData ?? 0n,
              STAKED_OOGA_TOKEN_DETAILS.decimals,
            ),
      )

  return (
    <div className="flex flex-col pt-5">
      <div>
        <p className="font-semibold text-[15px] pb-6">
          {type === 'allocate'
            ? 'Allocate your sOOGA in order to earn rewards'
            : 'Deallocate sOOGA '}
        </p>
        <StakeFormFields
          type={type}
          allocatedBalance={formatUnits(
            allocationData ?? 0n,
            STAKED_OOGA_TOKEN_DETAILS.decimals,
          )}
        />
      </div>

      <div className="mt-4 mb-4">
        {isConnected ? (
          <Button
            className="w-full mt-4 mb-4"
            disabled={isAllocationButtonDisabled}
            onClick={onAllocationSubmit}
            isLoading={isLoading}
          >
            {debouncedStakeButtonText}
          </Button>
        ) : (
          <ObConnectButton fullWidth />
        )}
      </div>
    </div>
  )
}

export default AllocateOogaForm
