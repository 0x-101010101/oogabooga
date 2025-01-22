'use client'

import ConnectWallet from '@/app/competition/connect-wallet'
import Instruction from '@/app/competition/instruction/instruction'
import Leaderboard from '@/app/competition/leaderboard/leaderboard'
import SignUp from '@/app/competition/registration-form/sign-up'
import CompetitionMessage from '@/app/competition/trade/competition-message'
import Trade from '@/app/competition/trade/trade'
import ContentLoader from '@/components/ob-loader/content-loader'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useObConfig } from '@/hooks/use-ob-config'
import { useState } from 'react'
import { berachainTestnetbArtio } from 'viem/chains'
import { COMPETITION_TABS } from './constant'

type CompetitionTabsProps = {
  isLoading: boolean
  isRegistered: boolean
  refetchRegistered: () => void
}

const CompetitionTabs = ({
  isLoading,
  isRegistered,
  refetchRegistered,
}: CompetitionTabsProps) => {
  const { chainId } = useObConfig()
  const [currentTab, setCurrentTab] = useState(COMPETITION_TABS[0].value)

  if (chainId !== berachainTestnetbArtio.id) return <ConnectWallet />

  if (isLoading) return <ContentLoader />

  if (!isRegistered) return <SignUp refetchRegistered={refetchRegistered} />

  return (
    <div>
      <div className="px-[10px] xs:px-5 md:px-0 flex flex-col lg:flex-row justify-start w-full mx-[8px] max-w-[410px] lg:max-w-full min-w-[96%] items-start lg:items-end">
        <div className="max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px] md:mx-[8px]] mb-1 md:mb-0">
          <ObTabs
            activeTab={currentTab}
            tabs={COMPETITION_TABS}
            handleTabChange={setCurrentTab}
            containerClasses="border-none bg-black w-[360px]"
            buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
            nameClasses="text-[13px] font-medium"
          />
        </div>
        {currentTab === COMPETITION_TABS[0].value && <CompetitionMessage />}
      </div>

      <>
        {currentTab === COMPETITION_TABS[0].value && <Trade />}

        {currentTab === COMPETITION_TABS[1].value && (
          <Instruction setCurrentTab={setCurrentTab} />
        )}

        {currentTab === COMPETITION_TABS[2].value && (
          <Leaderboard setCurrentTab={setCurrentTab} />
        )}
      </>
    </div>
  )
}

export default CompetitionTabs
