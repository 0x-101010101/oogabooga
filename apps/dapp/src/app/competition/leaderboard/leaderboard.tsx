import LeaderboardStats from '@/app/competition/leaderboard/leaderboard-stats'
import LeaderboardTable from './leaderboard-table/leaderboard-table'

type LeaderboardProps = {
  setCurrentTab: (tab: string) => void
}

const Leaderboard = ({ setCurrentTab }: LeaderboardProps) => {
  return (
    <div className="w-full">
      <LeaderboardStats setCurrentTab={setCurrentTab} />
      <LeaderboardTable />
    </div>
  )
}

export default Leaderboard
