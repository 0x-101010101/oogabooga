import BondedTokenAmountControl from '@/app/bond/bond-form/bond-token-amount-control'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useObConfig } from '@/hooks/use-ob-config'
import { BondedTokenAmountControlTypes } from '@/lib/constants'
import { formatWithSpaces } from '@/lib/utils'
import { useEffect } from 'react'
import type { GetBalanceData } from 'wagmi/query'

type BondFormFieldsProps = {
  type: 'bond' | 'unbond' | 'allocate' | 'unAllocate'
  allocatedBalance?: number
  oogaBalance?: GetBalanceData
  boogaBalance?: GetBalanceData
}

const BondFormFields = ({
  type,
  allocatedBalance,
  oogaBalance,
  boogaBalance,
}: BondFormFieldsProps) => {
  const { BONDED_OOGA_TOKEN_DETAILS, OOGA_TOKEN_DETAILS } = useObConfig()

  const bondForm = useBondFormContext()

  const tokenAmount = bondForm.watch('tokenAmount')
  const cooldownRatio = bondForm.watch('cooldownRatio')

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    let bondedTokenAmount = tokenAmount

    if (cooldownRatio !== 0 && type === 'unbond') {
      bondedTokenAmount = (
        (Number.parseInt(tokenAmount || '0') * cooldownRatio) /
        100
      ).toFixed(2)
    }

    bondForm.setValue('bondedTokenAmount', bondedTokenAmount)
    bondForm.setValue(
      'styledBondedTokenAmount',
      formatWithSpaces(bondedTokenAmount),
    )
  }, [tokenAmount, cooldownRatio])

  return (
    <div className="flex flex-col gap-4">
      {(type === 'bond' || type === 'unbond') && (
        <BondedTokenAmountControl
          token={
            type === 'unbond' ? BONDED_OOGA_TOKEN_DETAILS : OOGA_TOKEN_DETAILS
          }
          balance={type === 'unbond' ? boogaBalance : oogaBalance}
          price={23}
          usdPrice={230}
          isPriceFetching={false}
          disabled={!IS_STAKING_AVAILABLE}
          label={type === 'bond' ? 'Bond' : 'Unbond'}
          type={BondedTokenAmountControlTypes.token}
        />
      )}
      <BondedTokenAmountControl
        token={
          type === 'unbond' ? OOGA_TOKEN_DETAILS : BONDED_OOGA_TOKEN_DETAILS
        }
        balance={
          type === 'allocate'
            ? boogaBalance
            : type === 'unbond'
              ? oogaBalance
              : boogaBalance
        }
        price={23}
        usdPrice={230}
        isPriceFetching={false}
        disabled={
          type === 'bond' ||
          type === 'unbond' ||
          (type === 'unAllocate' && !allocatedBalance) ||
          !IS_STAKING_AVAILABLE
        }
        label={
          type === 'bond' || type === 'unbond'
            ? 'For'
            : type === 'allocate'
              ? 'Allocate'
              : 'Deallocate'
        }
        type={BondedTokenAmountControlTypes.bondedToken}
        allocatedBalance={type === 'unAllocate' ? allocatedBalance : undefined}
      />
    </div>
  )
}

export default BondFormFields
