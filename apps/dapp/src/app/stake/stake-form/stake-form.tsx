'use client'

import { STAKE_FORM_STEPS } from '@/app/stake/constant'
import AllocateOogaForm from '@/app/stake/stake-form/allocate-step/allocate-ooga-form'
import StakeOogaForm from '@/app/stake/stake-form/stake-step/stake-ooga-form'
import SuccessMessage from '@/app/stake/success-message'
import ObCard from '@/components/ob-card/ob-card'
import Stepper from '@/components/stepper/stepper'
import { useObConfig } from '@/hooks/use-ob-config'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useEffect, useState } from 'react'

const StakeForm = () => {
  const { STAKED_OOGA_TOKEN_DETAILS } = useObConfig()

  const stakeForm = useStakeFormContext()
  const stakeFormStep = stakeForm.watch('stakeFormStep')
  const stakeFormSubStep = stakeForm.watch('stakeFormSubStep')
  const stakedTokenAmount = stakeForm.watch('stakedTokenAmount')

  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  })
  const [isBalanceChecked, setIsBalanceChecked] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (
      !isBalanceChecked &&
      sOogaBalance &&
      sOogaBalance.value > 0n &&
      stakeFormStep === STAKE_FORM_STEPS[0].name
    ) {
      stakeForm.setValue('stakeFormStep', STAKE_FORM_STEPS[1].name)
      setIsBalanceChecked(true)
    }
  }, [sOogaBalance])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.setValue('stakedTokenAmount', '')
    stakeForm.setValue('styledTokenAmount', '')
    stakeForm.setValue('styledTokenAmount', '')
    stakeForm.setValue('tokenAmount', '')
    stakeForm.setValue('stakeFormSubStep', STAKE_FORM_STEPS[0].subSteps?.[0]!)
  }, [stakeFormStep])

  const handleStepClick = (stepIndex: number) => {
    const step = STAKE_FORM_STEPS[stepIndex]
    stakeForm.setValue('stakeFormSubStep', step.subSteps?.[0]!)
    if (step) {
      stakeForm.setValue('stakeFormStep', step.name)
    }
  }

  return (
    <div className="flex flex-col gap-5 max-w-[463px]">
      <ObCard
        containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
        contentClasses="pb-2 border-none"
        content={
          <div className="flex flex-col w-full items-left gap-2 justify-between">
            <Stepper
              steps={STAKE_FORM_STEPS}
              activeStep={STAKE_FORM_STEPS.findIndex(
                (step) => step.name === stakeFormStep,
              )}
              onStepClick={handleStepClick}
              activeSubStep={STAKE_FORM_STEPS.find(
                (step) => step.name === stakeFormStep,
              )?.subSteps?.findIndex((subStep) => subStep === stakeFormSubStep)}
            />

            <div className="border-b border-[#404040] mt-1" />

            {stakeFormStep === STAKE_FORM_STEPS[0].name && (
              <StakeOogaForm
                onSuccess={() =>
                  stakeForm.setValue('stakeFormStep', STAKE_FORM_STEPS[1].name)
                }
                type="stake"
              />
            )}

            {stakeFormStep === STAKE_FORM_STEPS[1].name && (
              <AllocateOogaForm
                onSuccess={() =>
                  stakeForm.setValue('stakeFormStep', STAKE_FORM_STEPS[2].name)
                }
                type="allocate"
              />
            )}

            {stakeFormStep === STAKE_FORM_STEPS[2].name && (
              <SuccessMessage
                tokenAmount={stakedTokenAmount}
                successMessage="You have successfully allocated your sOOGA"
              />
            )}
          </div>
        }
      />
    </div>
  )
}

export default StakeForm
