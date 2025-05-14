import { Progress } from '../ui/progress'

type FilledPercentProps = {
  value: number
}

const FilledPercent = ({ value }: FilledPercentProps) => {
  return (
    <div className="flex flex-col items-end">
      <div className="flex flex-row gap-2 items-center">
        <Progress value={value} className="w-[30px] h-[5px]" />
        <p className="text-[13px] text-white">{value}%</p>
      </div>
    </div>
  )
}

export default FilledPercent
