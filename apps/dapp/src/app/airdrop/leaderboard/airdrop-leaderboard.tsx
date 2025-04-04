import LeaderboardTable from '@/app/airdrop/leaderboard/leaderboard-table'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObCard from '@/components/ob-card/ob-card'
import { Input } from '@/components/ui/input'
import Image from 'next/image'
import { useState } from 'react'

const AirdropLeaderboard = () => {
  const [searchQuery, setSearchQuery] = useState('')

  return (
    <ObCard
      containerClasses="flex flex-col flex-1 lg:min-w-[520px] xl:min-w-[620px] w-full lg:max-w-[520px] xl:max-w-[620px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]!"
      contentClasses="flex flex-col justify-start items-center p-2! border-none grow  px-4!"
      content={
        <div className="flex flex-col items-start w-full p-2 px-3">
          <div className="flex flex-row justify-between w-full">
            <div className="flex flex-row gap-2 items-center flex-1">
              <p className="font-medium text-[26px] mb-4 mt-2 ">Leaderboard</p>
              <InfoTooltip
                imgClasses="top-[-5px] relative"
                text="$OOGA allocation was determined by fees generated, and not directly dictated more number of swaps or volume. The snapshot was taken on Friday 28th, 11:59pm UTC."
                textClasses="text-[13px]"
              />
            </div>
            <div className="flex flex-1 relative h-fit">
              <Input
                value={searchQuery}
                placeholder="Search by address"
                className=" p-2 h-[40px] w-full placeholder:text-mainblack-foreground bg-input-bg rounded-lg focus:border-mainblack-foreground"
                onInput={(e) => setSearchQuery(e.currentTarget.value)}
                icon={
                  <Image
                    width={18}
                    height={18}
                    src="/icons/search.svg"
                    alt="Search"
                    className="opacity-60"
                  />
                }
              />
            </div>
          </div>
          <LeaderboardTable searchQuery={searchQuery} />
        </div>
      }
    />
  )
}

export default AirdropLeaderboard
