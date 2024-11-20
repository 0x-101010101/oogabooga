'use client'
import { checkAddress } from '@/api/ob-api/ob-api'
import Balance from '@/app/oogabucks/balance/balance'
import CodeForm from '@/app/oogabucks/code-form/code-form'
import Info from '@/app/oogabucks/info'
import HoldBlock from '@/app/oogabucks/rewards/hold-block'
import Rewards from '@/app/oogabucks/rewards/rewards'
import { CONFIG } from '@/config/env'
import { isArbitrum } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { redirect } from 'next/navigation'
import { useAccount } from 'wagmi'

export default function Page({ params }: { params: { code: string[] } }) {
  const { address, chainId } = useAccount()

  const { data } = useQuery({
    queryKey: ['checkAddress'],
    queryFn: () => checkAddress(address!),
    enabled: !!address && isArbitrum(chainId),
  })

  if (!CONFIG.IS_OOGA_BUCKS_ENABLED) redirect('/')

  if (!data && address && isArbitrum(chainId)) return null

  if (!address || params?.code?.length || !isArbitrum(chainId))
    return <Rewards code={params.code?.[0]} />

  return (
    <div className="flex flex-col gap-4 py-12 max-w-[1280px] w-full m-4 items-center px-4">
      <CodeForm />
      <HoldBlock />
      {address && isArbitrum(chainId) && <Balance />}
      <Info />
    </div>
  )
}
