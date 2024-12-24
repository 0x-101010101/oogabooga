import { getClaimTxn } from '@/api/ob-api/ob-api'
import { formatTimestamp, getCurrentTimezoneString } from '@/app/explorer/utils'
import { OOGA_BUCKS_TOKEN_DETAILS } from '@/app/oogabucks/constant'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import ObCard from '@/components/ob-card/ob-card'
import ObLoader from '@/components/ob-loader/ob-loader'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { formatAddressString, formatBigIntTokenAmount } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { arbitrum } from 'viem/chains'

const ClaimTxs = () => {
  const { chainId } = useObConfig()
  const { data: convertTxn, isLoading } = useQuery({
    queryKey: ['getClaimTxn', chainId],
    queryFn: () => getClaimTxn(chainId ?? DEFAULT_CHAIN_ID),
  })

  return (
    <ObCard
      header="Claims"
      containerClasses="flex flex-col flex-1 lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden"
      contentClasses="flex flex-col justify-center items-center !p-2 border-none flex-grow min-h-[400px] max-h-[380px]"
      content={
        isLoading ? (
          <div className="flex flex-row w-full h-full justify-center items-center">
            <ObLoader horizontal />
          </div>
        ) : (
          <div className="w-full overflow-y-scroll">
            {convertTxn && (
              <table className="w-full text-[14px]">
                <thead className="text-[12px] text-[#787878] font-normal mb-2">
                  <tr>
                    <th className="text-left pb-2">Address</th>
                    <th className="text-left pb-2">Tx hash</th>
                    <th className="text-center pb-2">Amount</th>
                    <th className="text-right pb-2">
                      Date {getCurrentTimezoneString()}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {convertTxn?.map((txn) =>
                    txn ? (
                      <tr key={txn.txHash + txn.address + txn.amount}>
                        <td className="text-left pb-4">
                          <ExplorerLink
                            isAddress
                            address={txn.address}
                            iconSize={13}
                            text={formatAddressString(txn.address)}
                            textClasses="text-[14px] font-normal"
                            customChainId={arbitrum.id}
                          />
                        </td>
                        <td className="text-left pb-4">
                          <ExplorerLink
                            address={txn.txHash}
                            iconSize={13}
                            text={formatAddressString(txn.txHash)}
                            textClasses="text-[14px] font-normal"
                            customChainId={arbitrum.id}
                          />
                        </td>
                        <td className="text-center pb-4">
                          {txn.amount
                            ? formatBigIntTokenAmount(
                                BigInt(txn.amount),
                                OOGA_BUCKS_TOKEN_DETAILS.decimals,
                              )
                            : '-'}
                        </td>
                        <td className="text-right whitespace-nowrap pb-4">
                          {formatTimestamp(
                            new Date(txn.timestamp).getTime() / 1000,
                          )}
                        </td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            )}
          </div>
        )
      }
    />
  )
}

export default ClaimTxs
