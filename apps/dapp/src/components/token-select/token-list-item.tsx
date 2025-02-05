import type { Token } from '@/api/ob-api/types'
import CopyLabel from '@/components/copy-label/copy-label'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useReverseSwapDirection } from '@/hooks/use-reverse-swap-direction'
import { type PriceData, TokenAmountControlTypes } from '@/lib/types'
import {
  formatLargeNumber,
  formatTokenBalance,
  formatTokenSymbol,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useState } from 'react'

type TokenItemProps = {
  token: Token & PriceData
  disabled?: boolean
  isBalanceFetching?: boolean
}

const TokenListItem = ({
  token,
  disabled,
  isBalanceFetching,
}: TokenItemProps) => {
  const { reverseSwapDirection } = useReverseSwapDirection()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const amountControlType = useOBStore.use.amountControlType()
  const setIsSelectTokenDialogOpen = useOBStore.use.setIsSelectTokenDialogOpen()
  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  const [isHovered, setIsHovered] = useState(false)

  const handleTokenItemClick = () => {
    if (disabled) return

    const isPayType = amountControlType === TokenAmountControlTypes.Pay
    const isSameAddress =
      token.address === (isPayType ? toToken.address : fromToken.address)

    if (isSameAddress) {
      reverseSwapDirection()
    } else {
      isPayType ? setFromToken(token) : setToToken(token)
    }

    setIsSelectTokenDialogOpen(false)
  }

  const tokenBalance = roundAmount(token.balance, 6)

  return (
    <div
      className={`py-2 px-3 flex flex-row justify-between ${disabled ? ' cursor-default opacity-40 ' : ' cursor-pointer hover:bg-[#595959] '} text-white border rounded-lg `}
      onClick={handleTokenItemClick}
    >
      <div className="flex flex-row gap-2 items-center">
        <TokenAvatar
          tokenImageUrl={token.tokenURI}
          tokenName={token.name}
          size={30}
        />

        <div>
          <p className="font-bold text-[15px] ">
            {formatTokenSymbol(token.symbol)}
          </p>

          <div
            onMouseEnter={() => !token.isNative && setIsHovered(true)}
            onMouseLeave={() => !token.isNative && setIsHovered(false)}
            className="relative h-[18px]"
          >
            <p
              className={`text-[10px] transition-all duration-500 ease-in-out transform ${isHovered ? 'opacity-0 translate-y-[-10px]' : 'opacity-60'}`}
            >
              {token.name}
            </p>
            {!token.isNative && (
              <div
                className={`relative top-[-15px]  transition-all duration-500 ease-in-out transform ${
                  isHovered
                    ? 'opacity-60 translate-y-0'
                    : 'opacity-0 translate-y-4'
                }`}
              >
                <CopyLabel
                  labelText={token.address}
                  contentToCopy={token.address}
                  labelTextClasses="text-[10px]! text-white"
                  copyIconSize={8}
                  successMessage="Address copied to clipboard"
                />
              </div>
            )}
          </div>
        </div>
      </div>
      {token?.balance &&
        (isBalanceFetching ? (
          <Skeleton className="h-[10px] w-[50px]" />
        ) : (
          <div className="text-right flex flex-col">
            <small>
              {tokenBalance > 100_000
                ? formatLargeNumber(tokenBalance)
                : formatTokenBalance(tokenBalance)}
            </small>
            {!!token?.usdBalance && (
              <small className="text-[10px]  opacity-60">
                ${formatLargeNumber(token.usdBalance)}
              </small>
            )}
          </div>
        ))}
    </div>
  )
}

export { TokenListItem }
