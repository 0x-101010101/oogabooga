import { Skeleton } from '@/components/ui/skeleton'
import { usePageSize } from '@/hooks/use-page-size'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { TOKEN_AMOUNT_CONTROL_FIELD_NAMES } from '@/lib/constants/constants'
import type { TokenAmountControlTypes } from '@/lib/types'
import { formatLargeNumber, formatWithSpaces, roundAmount } from '@/lib/utils'

type CurrentTokenValueProps = {
  type: TokenAmountControlTypes
  price: number | undefined
  isPriceFetching?: boolean
}

const CurrentTokenValue = ({
  type,
  price,
  isPriceFetching,
}: CurrentTokenValueProps) => {
  const swapForm = useSwapFormContext()
  const amount = swapForm.watch(TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type])
  const { isMobile } = usePageSize()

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
          $
          {isMobile
            ? formatLargeNumber(roundAmount(Number(amount) * price))
            : formatWithSpaces(String(roundAmount(Number(amount) * price)))}
        </div>
      )}
    </>
  )
}

export default CurrentTokenValue
