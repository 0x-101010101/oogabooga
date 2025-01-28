import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import MobileLbRow from './mobile-lb-row'

type MobileLeaderboardTableProps = {
  userLeaderBoardData: TCLeaderBoardItem | undefined
  leaderBoardData: TCLeaderBoardItem[]
}

const MobileLbTable = ({
  userLeaderBoardData,
  leaderBoardData,
}: MobileLeaderboardTableProps) => (
  <div className="flex flex-col gap-4">
    {userLeaderBoardData && (
      <MobileLbRow
        trader={userLeaderBoardData}
        isLast={Number(leaderBoardData?.length) < 2}
        isCurrentTraderAddress
      />
    )}
    {leaderBoardData?.map((trader, i) => (
      <MobileLbRow
        key={trader.address}
        trader={trader}
        isLast={i + 1 === leaderBoardData?.length}
      />
    ))}
  </div>
)

export default MobileLbTable
