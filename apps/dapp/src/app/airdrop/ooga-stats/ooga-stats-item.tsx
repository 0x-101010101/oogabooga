type OogaStatsItemProps = {
  name: string
  value: string | undefined
}

const OogaStatsItem = ({ name, value }: OogaStatsItemProps) => {
  return (
    <div className="w-full border border-[#404040] p-4 rounded-lg text-center">
      <p className="text-[18px] font-medium text-[#787878] ">{name}</p>
      <p className="text-[26px] font-medium text-[#F5C142]">
        {value ? value : '-'}
      </p>
    </div>
  )
}

export default OogaStatsItem
