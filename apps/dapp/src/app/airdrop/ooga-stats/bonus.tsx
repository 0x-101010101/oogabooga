import InfoTooltip from '@/components/info-tooltip/info-tooltip'

type BonusProps = {
  bonus: string
  tooltip?: string
}

const Bonus = ({ bonus, tooltip }: BonusProps) => {
  return (
    <div className="rounded-lg h-[30px] text-white border border-[#404040] flex flex-row gap-2 items-center px-3 justify-center w-[48%] bg-[#1A1A1A]">
      <p className="text-[13px] uppercase">{bonus}</p>{' '}
      {tooltip && (
        <InfoTooltip
          textClasses="text-[13px]"
          imgClasses="mt-[-3px]"
          size={16}
          text={tooltip}
        />
      )}
    </div>
  )
}

export default Bonus
