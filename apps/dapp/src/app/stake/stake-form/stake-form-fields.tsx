import StakedTokenAmountControl from '@/app/stake/stake-form/stake-token-amount-control'
import { useObConfig } from '@/hooks/use-ob-config'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { StakedTokenAmountControlTypes } from '@/lib/constants'
import { formatWithSpaces } from '@/lib/utils'
import { useEffect } from 'react'
import type { GetBalanceData } from 'wagmi/query'

type StakeFormFieldsProps = {
  type: 'stake' | 'unstake' | 'allocate' | 'unAllocate'
  allocatedBalance?: number
  oogaBalance?: GetBalanceData
  soogaBalance?: GetBalanceData
}

const StakeFormFields = ({
  type,
  allocatedBalance,
  oogaBalance,
  soogaBalance,
}: StakeFormFieldsProps) => {
  const { STAKED_OOGA_TOKEN_DETAILS, OOGA_TOKEN_DETAILS } = useObConfig()

  const stakeForm = useStakeFormContext()

  const tokenAmount = stakeForm.watch('tokenAmount')
  const cooldownRatio = stakeForm.watch('cooldownRatio')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    let stakedTokenAmount = tokenAmount

    if (cooldownRatio !== 0 && type === 'unstake') {
      stakedTokenAmount = (
        (Number.parseInt(tokenAmount || '0') * cooldownRatio) /
        100
      ).toFixed(2)
    }

    stakeForm.setValue('stakedTokenAmount', stakedTokenAmount)
    stakeForm.setValue(
      'styledStakedTokenAmount',
      formatWithSpaces(stakedTokenAmount),
    )
  }, [tokenAmount, cooldownRatio])

  return (
    <div className="flex flex-col gap-4">
      {(type === 'stake' || type === 'unstake') && (
        <StakedTokenAmountControl
          token={
            type === 'unstake' ? STAKED_OOGA_TOKEN_DETAILS : OOGA_TOKEN_DETAILS
          }
          balance={type === 'unstake' ? soogaBalance : oogaBalance}
          price={23}
          usdPrice={230}
          isPriceFetching={false}
          disabled={false}
          label={type === 'stake' ? 'Stake' : 'Unstake'}
          type={StakedTokenAmountControlTypes.token}
        />
      )}
      <StakedTokenAmountControl
        token={
          type === 'unstake' ? OOGA_TOKEN_DETAILS : STAKED_OOGA_TOKEN_DETAILS
        }
        balance={
          type === 'allocate'
            ? soogaBalance
            : type === 'unstake'
              ? oogaBalance
              : soogaBalance
        }
        price={23}
        usdPrice={230}
        isPriceFetching={false}
        disabled={
          type === 'stake' ||
          type === 'unstake' ||
          (type === 'unAllocate' && !allocatedBalance)
        }
        label={
          type === 'stake' || type === 'unstake'
            ? 'For'
            : type === 'allocate'
              ? 'Allocate'
              : 'Deallocate'
        }
        type={StakedTokenAmountControlTypes.stakedToken}
        allocatedBalance={type === 'unAllocate' ? allocatedBalance : undefined}
      />
    </div>
  )
}

export default StakeFormFields
