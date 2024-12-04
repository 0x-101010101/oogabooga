import TransactionChart from '@/app/analytics/app-analytics/transactions/transactions-chart'
import { DEFAULT_TIMEFRAME, TIMEFRAME_OPTIONS } from '@/app/analytics/constant'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import type { TimeUnit } from '@oogabooga/indexer/types'
import { useState } from 'react'

const Transactions = () => {
  const [timeframe, setTimeframe] = useState<TimeUnit>(DEFAULT_TIMEFRAME)

  return (
    <ObCard
      header="Transactions"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex flex-col !p-2 border-none flex-grow min-h-[400px] flex-grow justify-center items-center"
      content={<TransactionChart timeframe={timeframe} />}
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

export default Transactions
