type SubStepsProps = {
  steps: string[]
  activeStep: number | undefined
}

const SubSteps = ({ steps, activeStep }: SubStepsProps) => (
  <div className="flex flex-row w-full h-full">
    {steps.map((_step, index) => {
      const isActive = activeStep !== undefined && index < activeStep
      const borderColor = isActive ? 'border-[#FFFFFF]' : 'border-[#787878]'
      const borderClass =
        index < steps.length - 1 ? `border-r ${borderColor}` : ''
      const bgColor = isActive ? 'bg-primary' : 'bg-transparent'

      return (
        <div
          key={index}
          className={`text-[12px] h-full flex-1 ${borderClass} ${bgColor}`}
        />
      )
    })}
  </div>
)

export default SubSteps
