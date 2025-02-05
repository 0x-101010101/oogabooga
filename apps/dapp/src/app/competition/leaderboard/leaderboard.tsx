import LeaderboardStats from '@/app/competition/leaderboard/leaderboard-stats'
import LeaderboardTable from './leaderboard-table/leaderboard-table'

const Leaderboard = () => {
  return (
    <div className="w-full">
      <LeaderboardStats />
      <LeaderboardTable />
    </div>
  )
}

export default Leaderboard
