import type { Token } from '@/api/ob-api/types'
import type { DcaControlTypes } from '@/app/strategies/lib/types'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import type { TokenAmountControlTypes } from '@/lib/types'
import { formatTokenSymbol } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Image from 'next/image'

type TokenSelectButtonProps = {
  token: Token
  type: TokenAmountControlTypes | DcaControlTypes
  disabled?: boolean
  classes?: string
}

const TokenSelectButton = ({
  token,
  type,
  disabled,
  classes,
}: TokenSelectButtonProps) => {
  const setIsSelectTokenDialogOpen = useOBStore.use.setIsSelectTokenDialogOpen()
  const setAmountControlType = useOBStore.use.setAmountControlType()

  const handleTokenSelectButtonClick = () => {
    if (disabled) return

    setAmountControlType(type)
    setIsSelectTokenDialogOpen(true)
  }

  return (
    <div
      onClick={handleTokenSelectButtonClick}
      className={`${disabled ? '' : 'cursor-pointer'} bg-input-bg  pl-3 w-[180px] flex flex-row justify-between items-center pr-2 ${classes}`}
    >
      <div className="flex flex-row space-x-1 items-center h-full">
        <TokenAvatar
          tokenName={token.name}
          tokenImageUrl={token.tokenURI}
          size={20}
        />
        <p className="text-[13px]">{formatTokenSymbol(token.symbol)}</p>
      </div>
      <Image src="/icons/dropdown.svg" width={4} height={3} alt="dropdown" />
    </div>
  )
}

export { TokenSelectButton }
