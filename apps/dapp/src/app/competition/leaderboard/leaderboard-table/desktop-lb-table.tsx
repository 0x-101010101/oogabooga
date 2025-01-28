import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import DesktopLeaderboardRow from '@/app/competition/leaderboard/leaderboard-table/desktop-lb-row'
import { PAGE_SIZE } from '@/app/competition/leaderboard/leaderboard-table/leaderboard-table'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { Skeleton } from '@/components/ui/skeleton'

type DesktopLeaderboardTableProps = {
  userLeaderBoardData: TCLeaderBoardItem | undefined
  leaderBoardData: TCLeaderBoardItem[]
  isFetching: boolean
}

const DesktopLbTable = ({
  userLeaderBoardData,
  leaderBoardData,
  isFetching,
}: DesktopLeaderboardTableProps) => (
  <table
    className="w-full text-[14px] "
    style={{ borderCollapse: 'separate', borderSpacing: '0 4px' }}
  >
    <thead className="text-[12px] text-[#787878] font-normal mb-2">
      <tr>
        <th className="text-left pb-2 pl-2">
          <div className="flex flex-row gap-1 items-center">
            <p>#</p>
            <InfoTooltip
              imgClasses="relative top-[-1px]"
              size={12}
              text="Leaderboard is ranked by BERA holdings"
            />
          </div>
        </th>
        <th className="text-left pb-2" />
        <th className="text-left pb-2">Address</th>
        <th className="text-left pb-2">
          <div className="flex flex-row gap-1 items-center">
            <p>Bera Balance</p>
            <InfoTooltip
              size={12}
              imgClasses="relative top-[-1px]"
              text="Balances are tracked on the OBLedger contract and will not appear in your own wallet (you will not be able to see your balance on the block explorer like normal)"
            />
          </div>
        </th>
        <th className="text-left pb-2">Value Swapped</th>
        <th className="text-left pb-2">Balance</th>
        <th className=" pb-2 text-right pr-2">Recent Swaps</th>
      </tr>
    </thead>
    <tbody>
      {isFetching ? (
        <>
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <tr key={index}>
              <td colSpan={7} className="text-center">
                <Skeleton className="w-full h-[25px] my-[6px]" />
              </td>
            </tr>
          ))}
        </>
      ) : (
        <>
          {userLeaderBoardData && (
            <DesktopLeaderboardRow
              trader={userLeaderBoardData}
              isCurrentTraderAddress
            />
          )}
          {leaderBoardData?.map((trader) => (
            <DesktopLeaderboardRow key={trader.address} trader={trader} />
          ))}
        </>
      )}
    </tbody>
  </table>
)

export default DesktopLbTable
