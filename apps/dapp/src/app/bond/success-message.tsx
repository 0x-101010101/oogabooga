import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import TokenAvatar from '@/components/token-avatar/token-avatar'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import Image from 'next/image'
import type React from 'react'

type SuccessMessageProps = {
  tokenAmount: string
  successMessage: string
  onButtonClick?: () => void
  buttonText?: string
}

const SuccessMessage: React.FC<SuccessMessageProps> = ({
  tokenAmount,
  onButtonClick,
  buttonText,
  successMessage,
}) => {
  const { BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  return (
    <div className="flex flex-col justify-center items-center min-h-[463px] gap-2">
      <Image
        src="/icons/statuses/success.svg"
        alt="Success status"
        width={30}
        height={30}
      />
      <p className="text-center"> {successMessage} </p>
      <div className="flex flex-row gap-2 items-center">
        <TokenAvatar
          tokenImageUrl={BONDED_OOGA_TOKEN_DETAILS?.tokenURI}
          tokenName={BONDED_OOGA_TOKEN_DETAILS?.symbol}
          size={20}
        />
        <p className="text-[26px] font-medium">{tokenAmount} bOOGA</p>
        {BONDED_OOGA_TOKEN_DETAILS && (
          <AddToWallet
            address={BONDED_OOGA_TOKEN_DETAILS.address}
            decimals={BONDED_OOGA_TOKEN_DETAILS.decimals}
            symbol={BONDED_OOGA_TOKEN_DETAILS.symbol}
            image={BONDED_OOGA_TOKEN_DETAILS.tokenURI}
            size={20}
          />
        )}
      </div>
      {onButtonClick && <Button onClick={onButtonClick}>{buttonText}</Button>}
    </div>
  )
}

export default SuccessMessage
