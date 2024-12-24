'use client'
import { getHolders } from '@/api/ob-api/ob-api'
import { OOGA_BUCKS_TOKEN_DETAILS } from '@/app/oogabucks/constant'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import ObCard from '@/components/ob-card/ob-card'
import ObLoader from '@/components/ob-loader/ob-loader'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { formatAddressString, formatBigIntTokenAmount } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { arbitrum } from 'viem/chains'

const Holders = () => {
  const { chainId } = useObConfig()
  const { data: holders, isLoading } = useQuery({
    queryKey: ['getHolders', chainId],
    queryFn: () => getHolders(chainId ?? DEFAULT_CHAIN_ID),
  })

  return (
    <ObCard
      header="Holders"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex flex-col justify-center items-center !p-2 border-none flex-grow min-h-[400px] max-h-[380px]"
      content={
        isLoading ? (
          <div className="flex flex-row w-full h-full justify-center items-center">
            <ObLoader horizontal />
          </div>
        ) : holders ? (
          <div className="flex flex-col overflow-y-scroll w-full">
            <div className="flex flex-row justify-between text-[12px] border-none h-[20px] text-[#787878] font-medium mb-2">
              <div className="h-[20px] flex-1">Address</div>
              <div className="h-[20px] flex-1 text-right">Volume</div>
            </div>

            {holders.map((holder) => (
              <div
                key={holder.address}
                className="text-[14px] flex flex-row items-baseline justify-between mb-4"
              >
                <ExplorerLink
                  isAddress
                  address={holder.address}
                  iconSize={13}
                  text={formatAddressString(holder.address)}
                  textClasses="text-[14px]"
                  customChainId={arbitrum.id}
                />
                <div className="flex-1 text-right">
                  {holder.total
                    ? formatBigIntTokenAmount(
                        BigInt(holder.total),
                        OOGA_BUCKS_TOKEN_DETAILS.decimals,
                      )
                    : '-'}
                </div>
              </div>
            ))}
          </div>
        ) : null
      }
    />
  )
}

export default Holders
