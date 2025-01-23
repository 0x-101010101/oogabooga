import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import {
  formatAddressString,
  formatBigIntTokenAmount,
  formatLargeNumber,
} from '@/lib/utils'
import Image from 'next/image'
import LeaderboardBadge from '../leaderboard-badge'
import RecentSwaps from './recent-swaps'
import UserStatusBadge from './user-status-badge'
import { getBorderColor } from './utils'

type LeaderboardRowProps = {
  trader: TCLeaderBoardItem
  beraPrice: number | undefined
  isCurrentTraderAddress?: boolean
}

const DesktopLeaderboardRow = ({
  trader,
  beraPrice,
  isCurrentTraderAddress,
}: LeaderboardRowProps) => {
  const borderColor = getBorderColor(trader.position)

  return (
    <tr key={trader.address} className="h-[38px]">
      <td
        className={`text-left rounded-l-lg border border-r-0 pl-2 ${borderColor}`}
      >
        {trader.position}
      </td>
      <td
        className={`text-left pl-2 border border-r-0 border-l-0 ${borderColor}`}
      >
        <LeaderboardBadge
          rank={trader.position ?? 4}
          profileImageUrl={trader.profileImageUrl}
          username={trader.username}
        />
      </td>
      <td className={`text-left border border-r-0 border-l-0 ${borderColor}`}>
        <div className="flex flex-row gap-2">
          <ExplorerLink
            isAddress
            address={trader.address}
            iconSize={13}
            text={formatAddressString(trader.address)}
            textClasses="text-[14px] font-normal"
          />
          {isCurrentTraderAddress && (
            <p className="h-[20px] w-[31px] bg-primary rounded-md text-[10px] text-[#4D3B27] text-center leading-[20px] font-medium">
              YOU
            </p>
          )}
          <UserStatusBadge status={trader.status} size={20} />
        </div>
      </td>
      <td
        className={`text-left leading-[38px] border border-r-0 border-l-0 ${borderColor}`}
      >
        <div className="flex flex-row justify-start items-center gap-1">
          <Image
            src={DEFAULT_FROM_TOKEN.tokenURI}
            alt="Bera"
            width={17}
            height={17}
          />{' '}
          {formatLargeNumber(
            Number(
              formatBigIntTokenAmount(
                trader.beraBalance,
                18,
                undefined,
                true,
                2,
              ),
            ),
          )}
        </div>
      </td>
      <td
        className={`text-left leading-[38px] border border-r-0 border-l-0 ${borderColor}`}
      >
        ${formatLargeNumber(Number(trader.totalVolumeUsd ?? 0))}
      </td>
      <td
        className={`text-left leading-[38px] border border-r-0 border-l-0 ${borderColor}`}
      >
        {beraPrice ? '$' : ''}
        {formatLargeNumber(
          Number(
            formatBigIntTokenAmount(
              trader.beraBalance,
              18,
              undefined,
              false,
              2,
            ),
          ) * (beraPrice ?? 1),
        )}
      </td>
      <td
        className={`max-w-[180px] text-right rounded-r-lg  border-l-0 border pr-2 ${borderColor}`}
      >
        <RecentSwaps swaps={trader.latestThreeSwaps} />
      </td>
    </tr>
  )
}

export default DesktopLeaderboardRow
