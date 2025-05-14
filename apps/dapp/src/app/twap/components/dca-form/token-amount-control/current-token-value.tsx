import { Skeleton } from '@/components/ui/skeleton'
import { formatWithSpaces, roundAmount } from '@/lib/utils'

type CurrentTokenValueProps = {
  price: number | undefined
  isPriceFetching?: boolean
  amount: string | undefined
}

const CurrentTokenValue = ({
  price,
  isPriceFetching,
  amount,
}: CurrentTokenValueProps) => {
  if (isPriceFetching) {
    return (
      <Skeleton
        className={`w-[40px] h-[12px]  absolute right-[15px] top-[16px] rounded-sm bg-[#515151]`}
      />
    )
  }

  return (
    <>
      {price && (
        <div
          className={`text-[10px] text-mainblack-foreground absolute right-[15px] top-[16px] w-[100px] overflow-hidden whitespace-nowrap text-ellipsis text-right`}
        >
          ${formatWithSpaces(String(roundAmount(Number(amount) * price)))}
        </div>
      )}
    </>
  )
}

export default CurrentTokenValue
