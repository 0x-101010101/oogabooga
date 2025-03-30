'use client'
import UsersChart from '@/app/analytics/app-analytics/users/users-chart'
import { TIMEFRAME_OPTIONS } from '@/app/analytics/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import type { TimeUnit } from '@oogabooga/indexer/types'
import { useState } from 'react'

const DEFAULT_USER_TIMEFRAME = 'week'

const Users = () => {
  const [timeframe, setTimeframe] = useState<TimeUnit>(DEFAULT_USER_TIMEFRAME)

  return (
    <ObCard
      header="Users"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex flex-col justify-center items-center p-2! border-none grow min-h-[400px]"
      content={<UsersChart timeframe={timeframe} />}
      headerEndAdornment={
        <ObTabs
          tabs={TIMEFRAME_OPTIONS}
          activeTab={timeframe}
          handleTabChange={setTimeframe}
        />
      }
    />
  )
}

export default Users
