import type { TwapAccount } from '@/api/ob-api/types'
import DepositForm from '@/app/twap/components/dca-form/deposit-form'
import type { UserTwapConsoleWithdraw } from '../../lib/types'

interface TwapProps {
  readyForTransfer: boolean
  isTransferButtonLoading: boolean
  balance: any
  disableTwapButton: boolean
  activateTwap: () => void
  handleConsoleWithdrawal: (params: UserTwapConsoleWithdraw) => Promise<void>
  twapAccount: TwapAccount | undefined
  isWithdrawalLoading: boolean
}

const DcaForm = ({
  readyForTransfer,
  isTransferButtonLoading,
  balance,
  disableTwapButton,
  activateTwap,
  handleConsoleWithdrawal,
  twapAccount,
  isWithdrawalLoading,
}: TwapProps) => {
  return (
    <div className="flex flex-col gap-2">
      <DepositForm
        readyForTransfer={readyForTransfer}
        disableTwapButton={disableTwapButton}
        isTransferButtonLoading={isTransferButtonLoading}
        twapAccountBalance={balance}
        activateTwap={activateTwap}
        handleConsoleWithdrawal={handleConsoleWithdrawal}
        twapAccount={twapAccount}
        isWithdrawalLoading={isWithdrawalLoading}
      />
    </div>
  )
}

export default DcaForm
