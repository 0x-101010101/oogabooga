'use client'
import { STAKE_FORM_TABS, UN_STAKE_FORM_STEPS } from '@/app/stake/constant'
import AllocateOogaForm from '@/app/stake/stake-form/allocate-step/allocate-ooga-form'
import StakeOogaForm from '@/app/stake/stake-form/stake-step/stake-ooga-form'
import SuccessMessage from '@/app/stake/success-message'
import ObCard from '@/components/ob-card/ob-card'
import Stepper from '@/components/stepper/stepper'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useEffect } from 'react'

const UnstakeForm = () => {
  const stakeForm = useStakeFormContext()
  const redeemFormStep = stakeForm.watch('redeemFormStep')
  const redeemFormSubStep = stakeForm.watch('redeemFormSubStep')
  const stakedTokenAmount = stakeForm.watch('stakedTokenAmount')

  const onUnstakeSuccess = () => {
    stakeForm.setValue('formType', STAKE_FORM_TABS[2].value)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.resetField('stakedTokenAmount')
    stakeForm.resetField('styledTokenAmount')
    stakeForm.resetField('styledTokenAmount')
    stakeForm.resetField('tokenAmount')
    stakeForm.resetField('duration')
  }, [redeemFormStep])

  const handleStepClick = (stepIndex: number) => {
    const step = UN_STAKE_FORM_STEPS[stepIndex]
    stakeForm.setValue('redeemFormSubStep', step.subSteps?.[0]!)
    if (step) {
      stakeForm.setValue('redeemFormStep', step.name)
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
              steps={UN_STAKE_FORM_STEPS}
              activeStep={UN_STAKE_FORM_STEPS.findIndex(
                (step) => step.name === redeemFormStep,
              )}
              onStepClick={handleStepClick}
              activeSubStep={UN_STAKE_FORM_STEPS.find(
                (step) => step.name === redeemFormStep,
              )?.subSteps?.findIndex(
                (subStep) => subStep === redeemFormSubStep,
              )}
            />

            <div className="border-b border-[#404040] mt-1" />

            {redeemFormStep === UN_STAKE_FORM_STEPS[0].name && (
              <AllocateOogaForm
                type="unAllocate"
                onSuccess={() => {
                  stakeForm.setValue(
                    'redeemFormStep',
                    UN_STAKE_FORM_STEPS[1].name,
                  )
                }}
              />
            )}

            {redeemFormStep === UN_STAKE_FORM_STEPS[1].name && (
              <StakeOogaForm
                type="unstake"
                onSuccess={() => {
                  stakeForm.setValue(
                    'redeemFormStep',
                    UN_STAKE_FORM_STEPS[2].name,
                  )
                }}
              />
            )}

            {redeemFormStep === UN_STAKE_FORM_STEPS[2].name && (
              <SuccessMessage
                tokenAmount={stakedTokenAmount}
                buttonText="View Cooldowns"
                onButtonClick={onUnstakeSuccess}
                successMessage="You have successfully initiated the cooldown period."
              />
            )}
          </div>
        }
      />
    </div>
  )
}

export default UnstakeForm
