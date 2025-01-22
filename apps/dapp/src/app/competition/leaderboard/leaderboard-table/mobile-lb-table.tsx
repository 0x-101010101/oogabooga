import type { TCLeaderBoardItem } from '@/api/ob-api/types'
import MobileLbRow from './mobile-lb-row'

type MobileLeaderboardTableProps = {
  userLeaderBoardData: TCLeaderBoardItem | undefined
  leaderBoardData: TCLeaderBoardItem[]
  beraPrice: number | undefined
}

const MobileLbTable = ({
  userLeaderBoardData,
  leaderBoardData,
  beraPrice,
}: MobileLeaderboardTableProps) => (
  <div className="flex flex-col gap-4">
    {userLeaderBoardData && (
      <MobileLbRow
        trader={userLeaderBoardData}
        beraPrice={beraPrice}
        isLast={Number(leaderBoardData?.length) < 2}
        isCurrentTraderAddress
      />
    )}
    {leaderBoardData?.map((trader, i) => (
      <MobileLbRow
        key={trader.address}
        trader={trader}
        beraPrice={beraPrice}
        isLast={i + 1 === leaderBoardData?.length}
      />
    ))}
  </div>
)

export default MobileLbTable
