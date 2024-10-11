import type { Token } from '@/api/ob-api/types'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { Button } from '@/components/ui/button'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import {
  BERA_EPSILON,
  TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
} from '@/lib/constants'
import type { TokenAmountControlTypes } from '@/lib/types'
import { formatWithSpaces, getNumberFromBigIntTokenAmount } from '@/lib/utils'

type MaxButtonProps = {
  type: TokenAmountControlTypes
  token: Token
}

const MaxButton = ({ type, token }: MaxButtonProps) => {
  const swapForm = useSwapFormContext()

  const { data } = useTokenBalance({ token })

  const handleMaxButtonClick = () => {
    if (!data) return

    let amount = getNumberFromBigIntTokenAmount(data.value, data.decimals)
    let amountString = (
      token.isNative
        ? amount > BERA_EPSILON
          ? amount - BERA_EPSILON
          : ''
        : amount
    ).toString()

    if (amountString.includes('e') || amountString === '') return

    const parts = amountString.split('.')
    if (parts[1] && parts[1].length > 6) {
      parts[1] = parts[1].slice(0, 6)
      amountString = parts.join('.')
      amount = Number.parseFloat(amountString)
    }
    swapForm.setValue(TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type], amount.toString())
    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(amount.toString()),
    )
  }

  return (
    <Button
      variant="link"
      className="absolute right-[12px] top-[1px] text-[#747474] hover:text-white font-light flex flex-row gap-1 items-center"
      onClick={handleMaxButtonClick}
    >
      <span>MAX</span>
      {token.isNative && (
        <InfoTooltip
          imgClasses="relative top-[-2px]"
          text="Balance - 0.01 BERA to cover fees"
          size={10}
        />
      )}
    </Button>
  )
}

export default MaxButton
