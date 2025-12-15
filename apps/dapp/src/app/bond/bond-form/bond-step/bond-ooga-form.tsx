import Image from 'next/image'
import { useEffect, useMemo } from 'react'
import { formatUnits, parseUnits } from 'viem'
import BondFormFields from '@/app/bond/bond-form/bond-form-fields'
import UnbondingCooldownPeriodField from '@/app/bond/bond-form/bond-step/unbonding-cooldown-period-field'
import { BOND_FORM_STEPS, UN_BOND_FORM_STEPS } from '@/app/bond/constant'
import { useBoogaUnbond } from '@/app/bond/hooks/use-booga-unbond'
import { useOogaBond } from '@/app/bond/hooks/use-ooga-bond'
import { useVestingData } from '@/app/bond/hooks/use-vesting-data'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { CONFIG, IS_STAKING_AVAILABLE } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { SECOND_TO_TIME_UNIT } from '@/lib/constants/constants'
import { formatBigIntTokenAmount } from '@/lib/utils'

type BondFormContentProps = {
  type: 'bond' | 'unbond'
  onSuccess?: () => void
  setCurTokenAmount?: (value: number) => void
}

const BondOogaForm = ({
  type,
  onSuccess,
  setCurTokenAmount,
}: BondFormContentProps) => {
  const { BONDED_OOGA_TOKEN_DETAILS, isConnected, OOGA_TOKEN_DETAILS } =
    useObConfig()

  const bondForm = useBondFormContext()
  const tokenAmount = bondForm.watch('tokenAmount')
  const durationInSeconds = bondForm.watch('durationInSeconds')

  const { data: oogaBalance } = useTokenBalance({ token: OOGA_TOKEN_DETAILS })
  const { data: bOogaBalance } = useTokenBalance({
    token: BONDED_OOGA_TOKEN_DETAILS,
  })
  const { minRedeemDuration, maxRedeemDuration, minRedeemRatio } =
    useVestingData()

  const isBondButtonDisabled = useMemo(() => {
    return (
      tokenAmount === '0' ||
      tokenAmount === '' ||
      !!(type === 'unbond' && bondForm?.formState?.errors?.duration?.message) ||
      Number(tokenAmount) >
        (type === 'unbond'
          ? Number(
              formatUnits(
                bOogaBalance?.value ?? 0n,
                BONDED_OOGA_TOKEN_DETAILS?.decimals ?? 18,
              ),
            )
          : Number(
              formatUnits(
                oogaBalance?.value ?? 0n,
                OOGA_TOKEN_DETAILS?.decimals ?? 18,
              ),
            ))
    )
  }, [
    type,
    tokenAmount,
    oogaBalance,
    bondForm?.formState?.errors?.duration?.message,
    bOogaBalance?.value,
    BONDED_OOGA_TOKEN_DETAILS,
    OOGA_TOKEN_DETAILS,
  ])

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500)

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS?.decimals ?? 18),
    [debouncedTokenAmount, OOGA_TOKEN_DETAILS],
  )

  const {
    isSufficientAllowance: isSufficientOogaAllowance,
    requestAllowance: requestOogaAllowance,
    isPending: isPendingOogaAllowance,
  } = useAllowance({
    token: OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: BONDED_OOGA_TOKEN_DETAILS.address,
  })

  const {
    isSufficientAllowance: isSufficientBOogaAllowance,
    requestAllowance: requestBOogaAllowance,
    isPending: isPendingBOogaAllowance,
  } = useAllowance({
    token: BONDED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: BONDED_OOGA_TOKEN_DETAILS.address,
  })

  const { bond, isPending: isBondPending } = useOogaBond({ onSuccess })

  const { unBond, isPending: isUnbondingPending } = useBoogaUnbond({
    onSuccess,
  })

  const isLoading = useMemo(
    () =>
      isBondPending ||
      isPendingOogaAllowance ||
      isPendingBOogaAllowance ||
      isUnbondingPending,
    [
      isBondPending,
      isPendingBOogaAllowance,
      isPendingOogaAllowance,
      isUnbondingPending,
    ],
  )

  const isTokenAmountDirty = !!bondForm.formState.dirtyFields.styledTokenAmount

  const bondButtonText = useMemo(() => {
    if (type === 'bond') {
      if (!isSufficientOogaAllowance || !isTokenAmountDirty) {
        return 'Approve OOGA'
      }
      return 'Bond'
    } else if (type === 'unbond') {
      if (!isSufficientBOogaAllowance || !isTokenAmountDirty) {
        return 'Approve bOOGA'
      }
      return 'Unbond'
    }
  }, [
    isSufficientOogaAllowance,
    isSufficientBOogaAllowance,
    type,
    isTokenAmountDirty,
  ])

  const debouncedBondButtonText = useDebouncedValue(bondButtonText, 1000)

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (!debouncedBondButtonText) return

    const subStep = debouncedBondButtonText.includes('Approve') ? 0 : 1

    if (type === 'bond') {
      bondForm.setValue(
        'bondFormSubStep',
        // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
        BOND_FORM_STEPS[0].subSteps?.[subStep]!,
      )
    } else if (type === 'unbond') {
      bondForm.setValue(
        'redeemFormSubStep',
        // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
        UN_BOND_FORM_STEPS[1].subSteps?.[subStep]!,
      )
    }
  }, [debouncedBondButtonText])

  const onBondSubmit = () => {
    if (type === 'bond') {
      if (isSufficientOogaAllowance) {
        bond(bigIntTokenAmount)
      } else {
        requestOogaAllowance()
      }
    } else if (type === 'unbond') {
      if (isSufficientBOogaAllowance) {
        bondForm.trigger('duration')

        if (!bondForm.formState.errors.duration) {
          unBond(bigIntTokenAmount, durationInSeconds)
          setCurTokenAmount?.(
            Number(formatBigIntTokenAmount(bigIntTokenAmount, 18)),
          )
        }
      } else {
        requestBOogaAllowance()
      }
    }
  }

  return (
    <div className="flex flex-col pt-5">
      <div>
        {type === 'bond' ? (
          <p className="font-semibold text-[15px] pb-6">
            Bond OOGA in exchange for bOOGA
          </p>
        ) : (
          <p className="font-semibold text-[15px] pb-6">Unbond your bOOGA</p>
        )}
        <BondFormFields
          type={type}
          oogaBalance={oogaBalance}
          boogaBalance={bOogaBalance}
        />
      </div>

      {type !== 'unbond' && (
        <div className="flex flex-row gap-2 opacity-40 bg-[#404040] p-[10px] rounded-lg mt-7">
          <Image
            src="/icons/warning.svg"
            alt="warning"
            width={20}
            height={20}
          />
          <p className="text-[13px]">
            Unbonding is subject to a cooldown. The minimum cooldown is{' '}
            {IS_STAKING_AVAILABLE ? (
              <strong>
                {minRedeemDuration / CONFIG.UNBOND_VESTING_BASE_UNIT}{' '}
                {SECOND_TO_TIME_UNIT[CONFIG.UNBOND_VESTING_BASE_UNIT]}s{' '}
              </strong>
            ) : (
              <strong>15 days </strong>
            )}
            and has a{' '}
            <strong>{IS_STAKING_AVAILABLE ? minRedeemRatio : 50}% fee</strong>,
            while the maximum cooldown is{' '}
            {IS_STAKING_AVAILABLE ? (
              <strong>
                {maxRedeemDuration / CONFIG.UNBOND_VESTING_BASE_UNIT}{' '}
                {SECOND_TO_TIME_UNIT[CONFIG.UNBOND_VESTING_BASE_UNIT]}s{' '}
              </strong>
            ) : (
              <strong>90 days </strong>
            )}
            and bears no fee.
          </p>
        </div>
      )}

      {type === 'unbond' && (
        <div className="pt-[10px]">
          <UnbondingCooldownPeriodField />
        </div>
      )}

      {type === 'unbond' && bondForm.formState.errors.duration && (
        <p className="text-red-500 text-[12px]">
          {bondForm.formState.errors.duration.message}
        </p>
      )}

      <div className="mt-4 mb-4">
        {isConnected ? (
          <Button
            className={`w-full ${IS_STAKING_AVAILABLE ? '' : 'cursor-not-allowed!'}`}
            disabled={isBondButtonDisabled || !IS_STAKING_AVAILABLE}
            onClick={onBondSubmit}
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

export default BondOogaForm
