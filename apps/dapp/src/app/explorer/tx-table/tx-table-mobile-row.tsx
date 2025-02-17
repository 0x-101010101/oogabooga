import type { TransactionHistoryItem } from '@/api/ob-api/types'
import { TokenAmount } from '@/app/explorer/tx-table/token-amount'
import { formatTimestamp } from '@/app/explorer/utils'
import CopyLabel from '@/components/copy-label/copy-label'
import ExplorerCopyAddress from '@/components/explorer-copy-address/explorer-copy-address'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import { formatAddressString } from '@/lib/utils'

type TxTableMobileRowProps = {
  route: TransactionHistoryItem
  address?: string
  currentTab: string
}

const TxTableMobileRow = ({
  route,
  address,
  currentTab,
}: TxTableMobileRowProps) => {
  return (
    <>
      <div className="flex flex-row">
        <div className="flex-1">
          <p className="font-medium text-[11px] text-[#787878]">Hash</p>
          <div className="flex flex-row gap-1">
            <p className="text-[14px] font-medium">
              {formatAddressString(route.txHash)}
            </p>
            <CopyLabel
              contentToCopy={route.txHash}
              copyIconSize={10}
              successMessage="Transaction hash copied to clipboard"
            />
            <ExplorerLink address={route.txHash} iconSize={13} />
          </div>
        </div>
        {(!address || currentTab === 'all') && (
          <div className="flex-1">
            <p className="font-medium text-[11px] text-[#787878]">Address</p>
            <ExplorerCopyAddress address={route.sender} />
          </div>
        )}
      </div>
      <div className="flex flex-row">
        <div className="flex-1">
          <p className="font-medium text-[11px] text-[#787878]">From</p>
          <TokenAmount
            tokenAddress={route.inputToken}
            tokenAmount={route.inputAmount}
          />
        </div>
        <div className="flex-1">
          <p className="font-medium text-[11px] text-[#787878]">To</p>
          <TokenAmount
            tokenAddress={route.outputToken}
            tokenAmount={route.amountOut}
          />
        </div>
      </div>
      <div className="">
        <p className="font-medium text-[11px] text-[#787878]">Date</p>
        {formatTimestamp(route.timestamp / 1000)}
      </div>
    </>
  )
}

export default TxTableMobileRow
