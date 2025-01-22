'use client'
import CompetitionTabs from '@/app/competition/competition-tabs'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { TRADING_LEDGER_ABI } from '@/lib/abi/trading-ledger-abi'
import { redirect } from 'next/navigation'
import { useReadContract } from 'wagmi'

const Page = () => {
  const { isMobile } = usePageSize()
  const { chainId, address } = useObConfig()

  const { data, isLoading, refetch } = useReadContract({
    abi: TRADING_LEDGER_ABI,
    functionName: 'players',
    args: [address],
    address: CONFIG.TRADING_LEDGER_CONTRACT,
    query: {
      enabled: !!chainId,
    },
  })
  const isRegistered = !!data?.[0]

  if (!CONFIG.IS_TRADING_COMPETITION_ENABLED) redirect('/')

  return (
    <div
      className="flex flex-1 justify-center items-center py-4"
      style={{
        background: `${(chainId && isRegistered) || isMobile ? '' : "url('/competition-bears.png') no-repeat bottom center / 900px 357px,"} url('/pattern.png') repeat black`,
      }}
    >
      <CompetitionTabs
        isLoading={isLoading}
        isRegistered={isRegistered}
        refetchRegistered={refetch}
      />
    </div>
  )
}

export default Page
