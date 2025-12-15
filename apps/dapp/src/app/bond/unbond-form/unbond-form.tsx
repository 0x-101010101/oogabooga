'use client'
import { useEffect, useState } from 'react'
import AllocateOogaForm from '@/app/bond/bond-form/allocate-step/allocate-ooga-form'
import BondOogaForm from '@/app/bond/bond-form/bond-step/bond-ooga-form'
import { BOND_FORM_TABS, UN_BOND_FORM_STEPS } from '@/app/bond/constant'
import SuccessMessage from '@/app/bond/success-message'
import ObCard from '@/components/ob-card/ob-card'
import Stepper from '@/components/stepper/stepper'
import { useBondFormContext } from '@/hooks/use-bond-form-context'

const UnbondForm = () => {
  const bondForm = useBondFormContext()
  const redeemFormStep = bondForm.watch('redeemFormStep')
  const redeemFormSubStep = bondForm.watch('redeemFormSubStep')

  const onUnbondSuccess = () => {
    bondForm.setValue('formType', BOND_FORM_TABS[2].value)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    bondForm.resetField('bondedTokenAmount')
    bondForm.resetField('styledTokenAmount')
    bondForm.resetField('styledTokenAmount')
    bondForm.resetField('tokenAmount')
    bondForm.resetField('duration')
  }, [redeemFormStep])

  const handleStepClick = (stepIndex: number) => {
    const step = UN_BOND_FORM_STEPS[stepIndex]
    // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
    bondForm.setValue('redeemFormSubStep', step.subSteps?.[0]!)
    if (step) {
      bondForm.setValue('redeemFormStep', step.name)
    }
  }

  const [curBondedTokenAmount, setCurBondedTokenAmount] = useState(0)

  return (
    <div className="flex flex-col gap-5 max-w-[463px]">
      <ObCard
        containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
        contentClasses="pb-2 border-none"
        content={
          <div className="flex flex-col w-full items-left gap-2 justify-between">
            <Stepper
              steps={UN_BOND_FORM_STEPS}
              activeStep={UN_BOND_FORM_STEPS.findIndex(
                (step) => step.name === redeemFormStep,
              )}
              onStepClick={handleStepClick}
              activeSubStep={UN_BOND_FORM_STEPS.find(
                (step) => step.name === redeemFormStep,
              )?.subSteps?.indexOf(redeemFormSubStep)}
            />

            <div className="border-b border-[#404040] mt-1" />

            {redeemFormStep === UN_BOND_FORM_STEPS[0].name && (
              <AllocateOogaForm
                type="unAllocate"
                onSuccess={() => {
                  bondForm.setValue(
                    'redeemFormStep',
                    UN_BOND_FORM_STEPS[1].name,
                  )
                }}
              />
            )}

            {redeemFormStep === UN_BOND_FORM_STEPS[1].name && (
              <BondOogaForm
                setCurTokenAmount={setCurBondedTokenAmount}
                type="unbond"
                onSuccess={() => {
                  bondForm.setValue(
                    'redeemFormStep',
                    UN_BOND_FORM_STEPS[2].name,
                  )
                }}
              />
            )}

            {redeemFormStep === UN_BOND_FORM_STEPS[2].name && (
              <SuccessMessage
                tokenAmount={String(curBondedTokenAmount)}
                buttonText="View Cooldowns"
                onButtonClick={onUnbondSuccess}
                successMessage="You have successfully initiated the cooldown period."
              />
            )}
          </div>
        }
      />
    </div>
  )
}

export default UnbondForm
