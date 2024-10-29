'use client'

import {
  STAKE_FORM_STEPS,
  STAKE_FORM_TABS,
  UN_STAKE_FORM_STEPS,
} from '@/app/stake/constant'
import Cooldowns from '@/app/stake/cooldowns/cooldowns'
import StakeForm from '@/app/stake/stake-form/stake-form'
import StakingStats from '@/app/stake/staking-stats/staking-stats'
import UnstakeForm from '@/app/stake/unstake-form/unstake-form'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { isBerachain } from '@/lib/utils'
import { useEffect } from 'react'
import { useChainId } from 'wagmi'

const StakeTypeTabs = () => {
  const stakeForm = useStakeFormContext()
  const formType = stakeForm.watch('formType')
  const chainId = useChainId()
  const isBerachainId = isBerachain(chainId)

  const handleFormTypeChange = (formType: string) => {
    stakeForm.setValue('formType', formType)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.setValue('redeemFormStep', UN_STAKE_FORM_STEPS[0].name)
    stakeForm.setValue('stakeFormStep', STAKE_FORM_STEPS[0].name)
    stakeForm.resetField('duration')
    stakeForm.resetField('durationInSeconds')
    stakeForm.resetField('stakedTokenAmount')
    stakeForm.resetField('tokenAmount')
    stakeForm.resetField('styledTokenAmount')
    stakeForm.resetField('styledStakedTokenAmount')
  }, [formType])

  return (
    <div className="flex flex-col gap-5 w-full">
      {isBerachainId && (
        <ObTabs
          activeTab={formType}
          tabs={STAKE_FORM_TABS}
          handleTabChange={handleFormTypeChange}
          containerClasses="border-none bg-black"
          buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
          nameClasses="text-[13px] font-medium"
        />
      )}

      <StakingStats />

      {isBerachainId && (
        <>
          {formType === STAKE_FORM_TABS[0].value && <StakeForm />}

          {formType === STAKE_FORM_TABS[1].value && <UnstakeForm />}

          {formType === STAKE_FORM_TABS[2].value && <Cooldowns />}
        </>
      )}
    </div>
  )
}

export default StakeTypeTabs
