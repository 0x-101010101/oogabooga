'use client'
import { AIRDROP_TABS } from '@/app/airdrop/constant'
import AirdropLeaderboard from '@/app/airdrop/leaderboard/airdrop-leaderboard'
import OogaStats from '@/app/airdrop/ooga-stats/ooga-stats'
import RedeemXooga from '@/app/airdrop/redeem-xooga'
import XoogaStats from '@/app/airdrop/xooga-stats'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import Timer from '@/components/timer/timer'
import { useObConfig } from '@/hooks/use-ob-config'
import { OOGA_AIRDROP_ABI } from '@/lib/abi/ooga-airdrop-abi'
import { useState } from 'react'
import { useReadContract } from 'wagmi'

const Page = () => {
  const [tab, setTab] = useState(AIRDROP_TABS[0].value)

  const { OOGA_AIRDROP_CONTRACT_ADDRESS } = useObConfig()

  const { data, isFetching } = useReadContract({
    address: OOGA_AIRDROP_CONTRACT_ADDRESS,
    abi: OOGA_AIRDROP_ABI,
    functionName: 'endExecution',
    args: [],
  })

  return (
    <div
      className="flex flex-1 justify-center items-center py-2 gap-2 flex-col px-2"
      style={{
        background: `url('/airdrop-bg.png') no-repeat `,
        backgroundSize: 'cover',
      }}
    >
      <ObCard
        containerClasses="lg:max-h-[80px] flex flex-col w-full! lg:flex-1 lg:min-w-[520px] lg:px-4 min-w-[98%] max-w-[98%] lg:min-w-[1044px] lg:max-w-[1044px] xl:min-w-[1144px] xl:max-w-[1144px] w-full m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]! pb-0! py-0!"
        contentClasses=" flex flex-col justify-start items-center border-none grow py-4! px-0! lg:px-0!"
        content={
          <div className="w-full flex flex-col lg:flex-row  justify-between gap-2 lg:gap-8 items-center">
            <p className="text-[16px] lg:text-[26px] font-medium lg:flex text-center lg:text-left">
              Airdrop claims and xOOGA redemptions will close in:
            </p>
            <Timer endTime={Number(data) * 1_000} isFetching={isFetching} />
          </div>
        }
      />

      <div className="flex w-full!  lg:flex-1 justify-center items-start pb-2 gap-2 flex-col lg:flex-row">
        <div className="flex flex-col gap-2 w-full lg:w-fit items-center md:items-stretch">
          <ObTabs
            activeTab={tab}
            tabs={AIRDROP_TABS}
            handleTabChange={setTab}
            containerClasses="border-none bg-black w-full! md:w-fit"
            buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
            nameClasses="text-[13px] font-medium"
          />
          {/*{tab === AIRDROP_TABS[0].value && <CheckEligibility />}*/}
          {tab === AIRDROP_TABS[1].value && <RedeemXooga />}

          {tab === AIRDROP_TABS[0].value && <OogaStats />}
          {tab === AIRDROP_TABS[1].value && <XoogaStats />}
        </div>
        <div className=" flex-col gap-0 hidden lg:flex">
          {/*<FlyingBera />/*/}
          <AirdropLeaderboard />
        </div>
      </div>
    </div>
  )
}

export default Page
