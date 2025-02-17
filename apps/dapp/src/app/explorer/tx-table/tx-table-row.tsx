import type { TransactionHistoryItem } from '@/api/ob-api/types'
import { TokenAmount } from '@/app/explorer/tx-table/token-amount'
import { formatTimestamp } from '@/app/explorer/utils'
import CopyLabel from '@/components/copy-label/copy-label'
import ExplorerCopyAddress from '@/components/explorer-copy-address/explorer-copy-address'
import ExplorerLink from '@/components/explorer-link/explorer-link'
import { formatAddressString } from '@/lib/utils'

type TxTableRowProps = {
  route: TransactionHistoryItem
  address?: string
  currentTab: string
  isMobile: boolean
}

const TxTableRow = ({ route, address, currentTab }: TxTableRowProps) => {
  return (
    <>
      <div className={'flex-1'}>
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
        <div className={'flex-1'}>
          <ExplorerCopyAddress address={route.sender} />
        </div>
      )}
      <div className="flex-1">
        <TokenAmount
          tokenAddress={route.inputToken}
          tokenAmount={route.inputAmount}
        />
      </div>
      <div className="flex-1">
        <TokenAmount
          tokenAddress={route.outputToken}
          tokenAmount={route.amountOut}
        />
      </div>
      <div className={'flex-1 text-right'}>
        {formatTimestamp(route.timestamp / 1000)}
      </div>
    </>
  )
}

export default TxTableRow
