'use client'

import { useEffect, useState } from 'react'
import AllocateOogaForm from '@/app/bond/bond-form/allocate-step/allocate-ooga-form'
import BondOogaForm from '@/app/bond/bond-form/bond-step/bond-ooga-form'
import { BOND_FORM_STEPS } from '@/app/bond/constant'
import SuccessMessage from '@/app/bond/success-message'
import ObCard from '@/components/ob-card/ob-card'
import Stepper from '@/components/stepper/stepper'
import { useBondFormContext } from '@/hooks/use-bond-form-context'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'

const BondForm = () => {
  const { BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  const bondForm = useBondFormContext()
  const bondFormStep = bondForm.watch('bondFormStep')
  const bondFormSubStep = bondForm.watch('bondFormSubStep')
  const bondedTokenAmount = bondForm.watch('bondedTokenAmount')

  const { data: bOogaBalance } = useTokenBalance({
    token: BONDED_OOGA_TOKEN_DETAILS,
  })
  const [isBalanceChecked, setIsBalanceChecked] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (
      !isBalanceChecked &&
      bOogaBalance &&
      bOogaBalance.value > 0n &&
      bondFormStep === BOND_FORM_STEPS[0].name
    ) {
      bondForm.setValue('bondFormStep', BOND_FORM_STEPS[1].name)
      setIsBalanceChecked(true)
    }
  }, [bOogaBalance])

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    bondForm.setValue('bondedTokenAmount', '')
    bondForm.setValue('styledTokenAmount', '')
    bondForm.setValue('styledTokenAmount', '')
    bondForm.setValue('tokenAmount', '')
    // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
    bondForm.setValue('bondFormSubStep', BOND_FORM_STEPS[0].subSteps?.[0]!)
  }, [bondFormStep])

  const handleStepClick = (stepIndex: number) => {
    const step = BOND_FORM_STEPS[stepIndex]
    // biome-ignore lint/suspicious/noNonNullAssertedOptionalChain: no need
    bondForm.setValue('bondFormSubStep', step.subSteps?.[0]!)
    if (step) {
      bondForm.setValue('bondFormStep', step.name)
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
              steps={BOND_FORM_STEPS}
              activeStep={BOND_FORM_STEPS.findIndex(
                (step) => step.name === bondFormStep,
              )}
              onStepClick={handleStepClick}
              activeSubStep={BOND_FORM_STEPS.find(
                (step) => step.name === bondFormStep,
              )?.subSteps?.indexOf(bondFormSubStep)}
            />

            <div className="border-b border-[#404040] mt-1" />

            {bondFormStep === BOND_FORM_STEPS[0].name && (
              <BondOogaForm
                onSuccess={() =>
                  bondForm.setValue('bondFormStep', BOND_FORM_STEPS[1].name)
                }
                type="bond"
              />
            )}

            {bondFormStep === BOND_FORM_STEPS[1].name && (
              <AllocateOogaForm
                onSuccess={() =>
                  bondForm.setValue('bondFormStep', BOND_FORM_STEPS[2].name)
                }
                type="allocate"
              />
            )}

            {bondFormStep === BOND_FORM_STEPS[2].name && (
              <SuccessMessage
                tokenAmount={bondedTokenAmount}
                successMessage="You have successfully allocated your bOOGA"
              />
            )}
          </div>
        }
      />
    </div>
  )
}

export default BondForm
