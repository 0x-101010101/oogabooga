import { Skeleton } from '@/components/ui/skeleton'

type TimerItemProps = {
  item: number
  isFetching?: boolean
}
const TimerItem = ({ item, isFetching }: TimerItemProps) => {
  return (
    <div className="w-[50px] h-[50px] leading-[50px] text-center border rounded-lg bg-[#262626 font-medium text-[15px] flex flex-row items-center justify-center">
      {isFetching ? (
        <Skeleton className="w-[30px] h-[15px]" />
      ) : item > 9 ? (
        item
      ) : (
        `0${item}`
      )}
    </div>
  )
}

export default TimerItem
