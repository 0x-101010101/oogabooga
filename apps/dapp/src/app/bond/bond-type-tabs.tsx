'use client'

import BondForm from '@/app/bond/bond-form/bond-form'
import BondingStats from '@/app/bond/bond-stats/bonding-stats'
import {
  BOND_FORM_STEPS,
  BOND_FORM_TABS,
  UN_BOND_FORM_STEPS,
} from '@/app/bond/constant'
import Cooldowns from '@/app/bond/cooldowns/cooldowns'
import UnbondForm from '@/app/bond/unbond-form/unbond-form'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useObConfig } from '@/hooks/use-ob-config'
import { useEffect } from 'react'

const BondTypeTabs = () => {
  const bondForm = useBondFormContext()
  const formType = bondForm.watch('formType')
  const { chainId } = useObConfig()

  const handleFormTypeChange = (formType: string) => {
    bondForm.setValue('formType', formType)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    bondForm.setValue('redeemFormStep', UN_BOND_FORM_STEPS[0].name)
    bondForm.setValue('bondFormStep', BOND_FORM_STEPS[0].name)
    bondForm.resetField('duration')
    bondForm.resetField('durationInSeconds')
    bondForm.resetField('bondedTokenAmount')
    bondForm.resetField('tokenAmount')
    bondForm.resetField('styledTokenAmount')
    bondForm.resetField('styledBondedTokenAmount')
  }, [formType])

  return (
    <div className="flex flex-col gap-5 w-full">
      {chainId && (
        <ObTabs
          activeTab={formType}
          tabs={BOND_FORM_TABS}
          handleTabChange={handleFormTypeChange}
          containerClasses="border-none bg-black w-full"
          buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
          nameClasses="text-[13px] font-medium"
        />
      )}

      <BondingStats />

      {chainId && (
        <>
          {formType === BOND_FORM_TABS[0].value && <BondForm />}

          {formType === BOND_FORM_TABS[1].value && <UnbondForm />}

          {formType === BOND_FORM_TABS[2].value && <Cooldowns />}
        </>
      )}
    </div>
  )
}

export default BondTypeTabs
