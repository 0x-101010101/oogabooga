import type { OBTradingStatus } from '@/api/ob-api/types'
import ObTooltip from '@/components/ob-tooltip/ob-tooltip'

import Image from 'next/image'

type UserStatusBadgeProps = {
  status: OBTradingStatus
  size?: number
}

const UserStatusBadge = ({ status, size }: UserStatusBadgeProps) => {
  const badgeSrc = `/icons/competition/${status === 'Super Bera' ? 'super' : 'gud'}.svg`
  if (status === 'None') return null

  return (
    <ObTooltip
      trigger={
        <Image
          src={badgeSrc}
          alt={`Rank badge`}
          width={size ?? 25}
          height={size ?? 25}
        />
      }
      text={
        status === 'Super Bera'
          ? 'Super Bera: 5 BERA start balance'
          : 'Gud Bera: 2 BERA start balance'
      }
    />
  )
}

export default UserStatusBadge
