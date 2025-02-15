import { Skeleton } from '@/components/ui/skeleton'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { TOKEN_AMOUNT_CONTROL_FIELD_NAMES } from '@/lib/constants'
import { TokenAmountControlTypes } from '@/lib/types'
import { formatLargeNumber, roundAmount } from '@/lib/utils'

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

  if (isPriceFetching) {
    return (
      <Skeleton
        className={`w-[40px] h-[12px]  absolute ${type === TokenAmountControlTypes.Pay ? 'right-[15px]' : 'right-[15px]'} top-[16px] rounded-sm bg-[#515151]`}
      />
    )
  }

  return (
    <>
      {price && (
        <p
          className={`text-[10px] text-mainblack-foreground absolute ${type === TokenAmountControlTypes.Pay ? 'right-[15px]' : 'right-[15px]'} top-[16px] max-w-[80px] overflow-hidden`}
        >
          ${formatLargeNumber(roundAmount(Number(amount) * price))}
        </p>
      )}
    </>
  )
}

export default CurrentTokenValue
