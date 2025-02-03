import SubSteps from '@/components/stepper/sub-steps'
import type { Step } from '@/lib/types'
import Image from 'next/image'
import React from 'react'

interface StepperProps {
  steps: Step[]
  activeStep: number
  activeSubStep?: number
  onStepClick?: (stepIndex: number) => void
}

const Stepper = ({
  steps,
  activeStep,
  onStepClick,
  activeSubStep,
}: StepperProps) => {
  return (
    <div className="flex flex-col items-center mt-4">
      <div className="flex justify-between items-center w-full">
        {steps.map((step, index) => (
          <React.Fragment key={index}>
            <div
              className={`z-40 flex text-[13px] text-[#4e3c27] items-center justify-center w-[30px] h-[30px] rounded-full border-1 ${
                index <= activeStep
                  ? 'bg-primary border-primary'
                  : 'bg-[#404040] !text-[#7d7d7d] border-[#404040]'
              } ${onStepClick && index < steps.length - 1 ? 'cursor-pointer' : 'cursor-default'}`}
              style={{
                marginRight: index < steps.length - 1 ? '-1px' : '0',
                marginLeft: index > 0 ? '-1px' : '0',
              }}
              onClick={() =>
                onStepClick && index < steps.length - 1 && onStepClick(index)
              }
            >
              {index < activeStep ? (
                <Image
                  src="/icons/step-success.svg"
                  alt="ok"
                  width={10}
                  height={10}
                />
              ) : index === steps.length - 1 ? (
                <Image
                  src={
                    index === activeStep
                      ? '/icons/final-step.svg'
                      : '/icons/final-step-white.svg'
                  }
                  alt="final step"
                  width={14}
                  height={14}
                />
              ) : (
                index + 1
              )}
            </div>
            {index < steps.length - 1 && (
              <div
                className={`flex-1 h-[10px] z-0 ${
                  index < activeStep ? 'bg-primary' : 'bg-[#404040]'
                }`}
                style={{ marginLeft: '-1px' }}
              >
                {step.subSteps && (
                  <SubSteps
                    steps={step.subSteps}
                    activeStep={index <= activeStep ? activeSubStep : undefined}
                  />
                )}
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="flex justify-between w-full mt-2">
        {steps.map((step, index) => (
          <div
            key={index}
            className={`text-[12px] ${
              index === activeStep ? 'text-white' : 'text-[#7d7d7d]'
            }`}
          >
            {step.name}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Stepper
