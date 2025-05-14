import InfoTooltip from '@/components/info-tooltip/info-tooltip'

type FormHeaderProps = {
  title: string
  description?: string
  endAdornment?: React.ReactNode
  infoTooltipText?: string
  containerClasses?: string
}

const FormHeader = ({
  title,
  endAdornment,
  description,
  infoTooltipText,
  containerClasses,
}: FormHeaderProps) => {
  return (
    <div
      className={`flex flex-row gap-2 justify-between items-center border-b border-[#404040] py-3 mb-3 ${containerClasses}`}
    >
      <div className="flex flex-row gap-2 items-center">
        {/*<div className="w-[20px] h-[20px] rounded-full bg-[#404040] text-white text-center text-[10px] leading-[20px]">*/}
        {/*  {step}*/}
        {/*</div>*/}
        <div>
          <p className="text-[15px] font-medium leading-[17px]">{title}</p>
          {description && (
            <p className="text-[13px] font-light text-[#787878]">
              {description}
            </p>
          )}
        </div>
        {infoTooltipText && <InfoTooltip text={infoTooltipText} />}
      </div>
      <div>{endAdornment}</div>
    </div>
  )
}

export default FormHeader
