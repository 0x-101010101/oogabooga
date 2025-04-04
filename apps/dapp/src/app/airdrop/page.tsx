'use client'
import { AIRDROP_TABS } from '@/app/airdrop/constant'
import AirdropLeaderboard from '@/app/airdrop/leaderboard/airdrop-leaderboard'
import OogaStats from '@/app/airdrop/ooga-stats/ooga-stats'
import RedeemXooga from '@/app/airdrop/redeem-xooga'
import XoogaStats from '@/app/airdrop/xooga-stats'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useState } from 'react'

const Page = () => {
  const [tab, setTab] = useState(AIRDROP_TABS[0].value)

  return (
    <div
      className="flex flex-1 justify-center items-center py-2 gap-2 flex-col lg:flex-row"
      style={{
        background: `url('/airdrop-bg.png') no-repeat `,
        backgroundSize: 'cover',
      }}
    >
      <div className="flex flex-col gap-2 py-4 w-full md:w-fit p-2 items-center md:items-stretch">
        <ObTabs
          activeTab={tab}
          tabs={AIRDROP_TABS}
          handleTabChange={setTab}
          containerClasses="border-none bg-black w-full md:w-fit"
          buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
          nameClasses="text-[13px] font-medium"
        />
        {/*{tab === AIRDROP_TABS[0].value && <CheckEligibility />}*/}
        {tab === AIRDROP_TABS[1].value && <RedeemXooga />}

        {tab === AIRDROP_TABS[0].value && <OogaStats />}
        {tab === AIRDROP_TABS[1].value && <XoogaStats />}
      </div>
      <div className=" flex-col gap-0 py-4 hidden lg:flex">
        {/*<FlyingBera />/*/}
        <AirdropLeaderboard />
      </div>
    </div>
  )
}

export default Page
