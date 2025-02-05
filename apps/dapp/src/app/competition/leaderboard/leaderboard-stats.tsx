import { getUserTCanalytics } from '@/api/ob-api/ob-api'
import {
  COMPETITION_TABS,
  OB_LEDGER_DESCRIPTION,
} from '@/app/competition/constant'
import LeaderboardBadge from '@/app/competition/leaderboard/leaderboard-badge'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { DEFAULT_FROM_TOKEN } from '@/lib/constants'
import {
  formatBigIntTokenAmount,
  formatLargeNumber,
  getExplorerLink,
} from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import { berachainTestnetbArtio } from 'viem/chains'

type LeaderboardStatsProps = {
  setCurrentTab: (tab: string) => void
}

const LeaderboardStats = ({ setCurrentTab }: LeaderboardStatsProps) => {
  const { address, chainId } = useObConfig()

  const { data, isFetching } = useQuery({
    queryKey: ['balance', address],
    queryFn: () =>
      getUserTCanalytics(chainId ?? berachainTestnetbArtio.id, address),
    enabled: !!chainId && !!address,
  })

  const { isMobile } = usePageSize()

  return (
    <div className="flex flex-col md:flex-row gap-4 max-w-[1280px] w-full pt-0 mt-2! px-2 pr-1">
      <ObWrapper
        className="w-full flex-col md:flex-row gap-4! items-start md:items-center justify-between text-white md:bg-[url('/c-gem.png')] md:bg-no-repeat  md:bg-bottom"
        style={{ backgroundSize: 200 }}
      >
        <div className="flex flex-col gap-2 md:border-r border-[#404040] pr-8 items-start">
          <h1 className="text-[20px] md:text-[26px] font-medium">
            The Trade-A-Thon
          </h1>
          {!isMobile && (
            <p className="text-[#787878] text-[13px] hidden md:block">
              All trades must be executed exclusively through the Ooga Booga{' '}
              <Link
                href={getExplorerLink(
                  CONFIG.TRADING_LEDGER_CONTRACT,
                  'address',
                  chainId,
                )}
                target="_blank"
                className="underline hover:text-white"
              >
                OBLedger
              </Link>
              <InfoTooltip size={15} text={OB_LEDGER_DESCRIPTION} /> router.{' '}
              <br />
              Transactions outside the router are not valid for the competition
              and will not go through.
            </p>
          )}
          {!isMobile && (
            <Button
              className="w-fit mt-4"
              onClick={() => setCurrentTab(COMPETITION_TABS[0].value)}
            >
              Trade{'   '}
              <Image
                src="/icons/button-arrow-right.svg"
                alt="trade"
                width={20}
                height={20}
              />
            </Button>
          )}
        </div>
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-fit md:gap-8">
          <div className="text-center flex flex-row justify-between items-center md:flex-col md:justify-start w-full md:w-fit ">
            <p className="text-[15px] text-[#787878]">Bera Balance</p>
            {isFetching ? (
              <Skeleton className="w-[50px] h-[35px]" />
            ) : (
              <div className="flex flex-row gap-1 items-center">
                <Image
                  src={DEFAULT_FROM_TOKEN.tokenURI}
                  alt="Bera"
                  width={25}
                  height={25}
                />
                <p className="text-[20px] md:text-[32px] font-medium">
                  {formatLargeNumber(
                    Number(
                      formatBigIntTokenAmount(
                        data?.beraBalance,
                        18,
                        undefined,
                        false,
                        2,
                      ),
                    ),
                  )}
                </p>
              </div>
            )}
          </div>
          <div className="text-center flex flex-row justify-between items-center md:flex-col md:justify-start w-full md:w-fit">
            <p className="text-[15px] text-[#787878]">Swap Volume </p>
            {isFetching ? (
              <Skeleton className="w-[50px] h-[35px]" />
            ) : (
              <p className="text-[20px] md:text-[32px] font-medium">
                ${formatLargeNumber(Number(data?.totalVolumeUsd ?? 0))}
              </p>
            )}
          </div>
          <div className="text-center flex flex-row justify-between items-center md:flex-col md:justify-start w-full md:w-fit">
            <p className="text-[15px] text-[#787878]">Position</p>
            {isFetching ? (
              <Skeleton className="w-[50px] h-[35px]" />
            ) : (
              <div className="flex flex-row gap-2 items-center">
                <LeaderboardBadge rank={data?.position ?? 4} size={30} />

                <p className="text-[20px] md:text-[32px] font-medium">
                  {data?.position ?? 0}
                </p>
              </div>
            )}
          </div>
        </div>
      </ObWrapper>
    </div>
  )
}

export default LeaderboardStats
