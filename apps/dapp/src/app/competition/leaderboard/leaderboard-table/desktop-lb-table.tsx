import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import DesktopLeaderboardRow from '@/app/competition/leaderboard/leaderboard-table/desktop-lb-row'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'

type DesktopLeaderboardTableProps = {
  userLeaderBoardData: TCLeaderBoardItem | undefined
  leaderBoardData: TCLeaderBoardItem[]
  beraPrice: number | undefined
}

const DesktopLbTable = ({
  userLeaderBoardData,
  leaderBoardData,
  beraPrice,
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
      {userLeaderBoardData && (
        <DesktopLeaderboardRow
          trader={userLeaderBoardData}
          beraPrice={beraPrice}
          isCurrentTraderAddress
        />
      )}
      {leaderBoardData?.map((trader) => (
        <DesktopLeaderboardRow
          key={trader.address}
          trader={trader}
          beraPrice={beraPrice}
        />
      ))}
    </tbody>
  </table>
)

export default DesktopLbTable
