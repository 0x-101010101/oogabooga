'use client'

import ConnectWallet from '@/app/competition/connect-wallet'
import Instruction from '@/app/competition/instruction/instruction'
import Leaderboard from '@/app/competition/leaderboard/leaderboard'
import SignUp from '@/app/competition/registration-form/sign-up'
import ContentLoader from '@/components/ob-loader/content-loader'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useObConfig } from '@/hooks/use-ob-config'
import { ClientService } from '@oogabooga/token-list-api/types'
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

  useFetchTokenList({ client: ClientService.TRADE_A_THON })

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
      </div>

      <>
        {currentTab === COMPETITION_TABS[0].value && <Instruction />}

        {currentTab === COMPETITION_TABS[1].value && <Leaderboard />}
      </>
    </div>
  )
}

export default CompetitionTabs
