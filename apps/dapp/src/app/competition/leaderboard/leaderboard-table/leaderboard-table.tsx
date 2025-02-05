import { getTCLeaderboard } from '@/api/ob-api/ob-api'
import DesktopLbTable from '@/app/competition/leaderboard/leaderboard-table/desktop-lb-table'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { isEqualAddress } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { berachainTestnetbArtio } from 'viem/chains'
import MobileLbTable from './mobile-lb-table'
import Pagination from './pagination'

const hiddenAddresses = [
  '0x8c2d66577e7cc4cf06c65f14724ee27afb6f7376',
  '0xf1abbeb5001d02f7f850eefd3c77aefb247ebba9',
  '0x24acd39c91ef16fa810d20883d80078fec969e4b',
]

export const PAGE_SIZE = 25

const LeaderboardTable = () => {
  const { isMobile } = usePageSize()
  const { chainId, address } = useObConfig()
  const [page, setPage] = useState(0)
  const [size, _setSize] = useState(PAGE_SIZE)
  const { data, isFetching } = useQuery({
    queryKey: ['getTCLeaderboard', page],
    queryFn: () =>
      getTCLeaderboard(
        chainId ?? berachainTestnetbArtio.id,
        page,
        size,
        address,
      ),
    enabled: !!chainId,
  })

  const leaderBoardData = data?.results
    ?.filter(
      (trader) => !hiddenAddresses.includes(trader.address.toLowerCase()),
    )
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

  const userLeaderBoardData = data?.results?.find((trader) =>
    isEqualAddress(trader.address, address),
  )

  return (
    <div className="flex flex-row gap-4 max-w-[1280px] w-full pt-0 mt-2! px-2 pr-1">
      <ObWrapper className="w-full flex-col! gap-4! items-start! justify-between text-white px-[10px]! md:px-[20px]!">
        <h1 className="text-[26px] font-medium">Leaderboard</h1>
        <div className="w-full">
          {isMobile ? (
            <MobileLbTable
              userLeaderBoardData={userLeaderBoardData}
              leaderBoardData={leaderBoardData ?? []}
            />
          ) : (
            <DesktopLbTable
              userLeaderBoardData={userLeaderBoardData}
              leaderBoardData={leaderBoardData ?? []}
              isFetching={isFetching}
            />
          )}
        </div>
        <Pagination
          page={page}
          size={size}
          total={data?.count ?? 0}
          onPageChange={setPage}
        />
      </ObWrapper>
    </div>
  )
}

export default LeaderboardTable
