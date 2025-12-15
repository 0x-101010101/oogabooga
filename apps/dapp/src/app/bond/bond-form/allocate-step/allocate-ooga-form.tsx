import { useEffect, useMemo } from 'react'
import { formatUnits, parseUnits } from 'viem'
import BondFormFields from '@/app/bond/bond-form/bond-form-fields'
import { BOND_FORM_STEPS } from '@/app/bond/constant'
import { useApproveBoogaUsage } from '@/app/bond/hooks/use-approve-booga-usage'
import { useBoogaAllocation } from '@/app/bond/hooks/use-booga-allocation'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { MAX_UINT256_MINUS_ONE } from '@/lib/constants/constants'

type AllocateOogaFormContentProps = {
  onSuccess?: () => void
  type: 'allocate' | 'unAllocate'
}

const AllocateOogaForm = ({
  onSuccess,
  type,
}: AllocateOogaFormContentProps) => {
  const { BONDED_OOGA_TOKEN_DETAILS, OOGA_TOKEN_DETAILS } = useObConfig()

  const { isConnected } = useObConfig()
  const bondForm = useBondFormContext()
  const tokenAmount = bondForm.watch('bondedTokenAmount')

  const { data: oogaBalance } = useTokenBalance({ token: OOGA_TOKEN_DETAILS })
  const { data: bOogaBalance } = useTokenBalance({
    token: BONDED_OOGA_TOKEN_DETAILS,
  })

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500)

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS?.decimals ?? 18),
    [debouncedTokenAmount, OOGA_TOKEN_DETAILS],
  )

  const {
    isSufficientAllowance,
    requestAllowance,
    isPending: isPendingAllowance,
  } = useAllowance({
    token: BONDED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: BONDED_OOGA_TOKEN_DETAILS.address,
  })

  const {
    isSufficientUsageAllowance,
    approveUsage,
    isPending: isUsageAllowancePending,
  } = useApproveBoogaUsage()

  const {
    allocate,
    isPending: isAllocationPending,
    allocationData,
  } = useBoogaAllocation({
    isAllocation: type === 'allocate',
    onSuccess,
  })

  const isLoading = useMemo(
    () => isAllocationPending || isPendingAllowance || isUsageAllowancePending,
    [isAllocationPending, isPendingAllowance, isUsageAllowancePending],
  )

  const bondButtonText = useMemo(() => {
    if (type === 'allocate') {
      if (!isSufficientAllowance) return 'Approve token'

      if (!isSufficientUsageAllowance) return 'Approve allocation'

      return 'Allocate'
    } else if (type === 'unAllocate') {
      return 'Deallocate'
    }
  }, [isSufficientAllowance, isSufficientUsageAllowance, type])

  const debouncedBondButtonText = useDebouncedValue(bondButtonText, 700)

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (type === 'unAllocate') return

    if (debouncedBondButtonText === 'Approve token')
      // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
      bondForm.setValue('bondFormSubStep', BOND_FORM_STEPS[1].subSteps?.[0]!)

    if (debouncedBondButtonText === 'Approve allocation')
      // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
      bondForm.setValue('bondFormSubStep', BOND_FORM_STEPS[1].subSteps?.[1]!)

    if (debouncedBondButtonText === 'Allocate')
      // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
      bondForm.setValue('bondFormSubStep', BOND_FORM_STEPS[1].subSteps?.[2]!)
  }, [debouncedBondButtonText, type])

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
              bOogaBalance?.value ?? 0n,
              BONDED_OOGA_TOKEN_DETAILS?.decimals ?? 18,
            )
          : allocationData.usersAllocation,
      )

  return (
    <div className="flex flex-col pt-5">
      <div>
        <p className="font-semibold text-[15px] pb-6">
          {type === 'allocate'
            ? 'Allocate your bOOGA in order to earn rewards'
            : 'Deallocate bOOGA '}
        </p>
        <BondFormFields
          type={type}
          allocatedBalance={allocationData.usersAllocation}
          oogaBalance={oogaBalance}
          boogaBalance={bOogaBalance}
        />
      </div>

      <div className="mt-4 mb-4">
        {isConnected ? (
          <Button
            className={`w-full mt-4 mb-4  ${IS_STAKING_AVAILABLE ? '' : 'cursor-not-allowed!'}`}
            disabled={isAllocationButtonDisabled}
            onClick={onAllocationSubmit}
            isLoading={isLoading}
          >
            {debouncedBondButtonText}
          </Button>
        ) : (
          <ObConnectButton fullWidth />
        )}
      </div>
    </div>
  )
}

export default AllocateOogaForm
