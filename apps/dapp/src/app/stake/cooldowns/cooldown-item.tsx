import ClaimButton from '@/app/stake/cooldowns/claim-button'
import { OOGA_TOKEN_DETAILS } from '@/lib/constants'
import { formatBigIntTokenAmount } from '@/lib/utils'
import type React from 'react'

interface CooldownItemProps {
  oogaAmount: bigint
  endTime: bigint
  index: number
  isPassedEndTime: (endTime: number) => boolean
  humanizeRemainingTime: (endTime: bigint) => string | undefined
  refetch: () => void
  isShowClaimButton: boolean
}

const CooldownItem: React.FC<CooldownItemProps> = ({
  oogaAmount,
  endTime,
  index,
  isPassedEndTime,
  humanizeRemainingTime,
  refetch,
  isShowClaimButton,
}) => {
  return (
    <div className="flex text-[13px] h-[50px] items-center" key={index}>
      <div className="flex-1 text-left">
        {formatBigIntTokenAmount(
          oogaAmount,
          OOGA_TOKEN_DETAILS.decimals,
          OOGA_TOKEN_DETAILS.symbol,
        )}
      </div>
      {isShowClaimButton && (
        <div className="flex-1 text-right">
          {isPassedEndTime(Number.parseInt(endTime.toString())) ? (
            <ClaimButton index={index} onSuccess={refetch} />
          ) : (
            humanizeRemainingTime(endTime)
          )}
        </div>
      )}
    </div>
  )
}

export default CooldownItem
