import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import RecentSwaps from '@/app/competition/leaderboard/leaderboard-table/recent-swaps'
import { getBorderColor } from '@/app/competition/leaderboard/leaderboard-table/utils'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import {
  formatAddressString,
  formatBigIntTokenAmount,
  formatLargeNumber,
} from '@/lib/utils'
import Image from 'next/image'
import { useMemo } from 'react'
import LeaderboardBadge from '../leaderboard-badge'

type MobileLeaderboardRowProps = {
  trader: TCLeaderBoardItem
  beraPrice: number | undefined
  isLast: boolean
  isCurrentTraderAddress?: boolean
}

const MobileLbRow = ({
  trader,
  beraPrice,
  isLast,
  isCurrentTraderAddress,
}: MobileLeaderboardRowProps) => {
  const borderColor = useMemo(
    () => getBorderColor(trader.position),
    [trader.position],
  )

  return (
    <div
      key={trader.address}
      className={`${isLast ? '' : 'border-b'}  gap-2 ${Number(trader.position) < 4 ? `border rounded-md ${borderColor}` : ''} p-[10px]`}
    >
      <div className="flex items-center justify-between">
        <div className="flex flex-row justify-between w-full items-center">
          <div className="flex flex-row items-center gap-1">
            <p className="mr-2 text-[12px] text-[#787878]">{trader.position}</p>
            <ExplorerLink
              isAddress
              address={trader.address}
              iconSize={13}
              text={formatAddressString(trader.address, 6)}
              textClasses="text-[14px] font-normal ml-2"
            />
            {/* <UserStatusBadge status={trader.status} size={20} /> */}
          </div>
          <div className="flex flex-row gap-2 items-center">
            {isCurrentTraderAddress && (
              <p className="h-[20px] w-[31px] bg-primary rounded-md text-[10px] text-[#4D3B27] text-center leading-[20px] font-medium">
                YOU
              </p>
            )}
            <LeaderboardBadge
              rank={trader.position ?? 4}
              username={trader.username}
              profileImageUrl={trader.profileImageUrl}
            />
          </div>
        </div>
      </div>
      <div className="flex flex-row justify-between mt-2">
        <div className="flex flex-col items-start">
          <p className="text-[#787878] text-[10px]">Bera balance</p>
          <div className="flex items-center">
            <Image
              src={DEFAULT_FROM_TOKEN.tokenURI}
              alt="Bera"
              width={17}
              height={17}
            />
            <span className="ml-2">
              {formatLargeNumber(
                Number(
                  formatBigIntTokenAmount(
                    trader.beraBalance,
                    18,
                    undefined,
                    false,
                    2,
                  ),
                ),
              )}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-center">
          <p className="text-[#787878] text-[10px]">Volume swapped</p>
          <div className="mt-1">
            ${formatLargeNumber(Number(trader.totalVolumeUsd ?? 0))}
          </div>
        </div>
        <div className="flex flex-col items-end">
          <p className="text-[#787878] text-[10px]">Balance</p>
          <div className="mt-1">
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
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-col items-start gap-1">
        <p className="text-[#787878] text-[10px]">Recent Swaps</p>
        <RecentSwaps swaps={trader.latestThreeSwaps} />
      </div>
    </div>
  )
}

export default MobileLbRow
