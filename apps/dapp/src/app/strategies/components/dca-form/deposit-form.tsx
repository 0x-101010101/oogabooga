import type { TwapAccount } from '@/api/ob-api/types'
import DepositDetails from '@/app/strategies/components/dca-form/deposit-details/deposit-details'
import FormHeader from '@/app/strategies/components/dca-form/form-header'
import FrequencyField from '@/app/strategies/components/dca-form/frequency-field'
import QuantityField from '@/app/strategies/components/dca-form/quantity-field'
import DcaTokenAmountControl from '@/app/strategies/components/dca-form/token-amount-control/dca-token-amount-control'
import { DCA_CONTROL_LABELS } from '@/app/strategies/lib/constants'
import {
  DcaControlTypes,
  type UserTwapConsoleWithdraw,
} from '@/app/strategies/lib/types'
import ObCard from '@/components/ob-card/ob-card'
import { TokenSelectDialog } from '@/components/token-select/token-select-dialog'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { DEFAULT_DCA_FROM_TOKEN } from '@/lib/constants'
import { Breakpoints } from '@/lib/constants'
import { TokenAmountControlTypes } from '@/lib/types'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import TwapButton from '../twap-button/twap-button'
import ReverseTwapDirection from './reverse-twap-direction'
import TwapSettingsDialog from './twap-settings'

const TwapSettings = () => {
  const { breakpoint } = usePageSize()
  const [open, setOpen] = useState<boolean>(false)

  return (
    <>
      <div className="flex flex-row gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className="mt-0! p-0 h-[32px] w-[32px] min-w-0 xl:h-[40px] xl:w-[40px]"
        >
          <Image
            src="/icons/settings.svg"
            alt="Settings"
            width={breakpoint === Breakpoints.XL ? 20 : 16}
            height={breakpoint === Breakpoints.XL ? 20 : 16}
          />
        </Button>
      </div>

      <TwapSettingsDialog open={open} setOpen={setOpen} />
    </>
  )
}

type DepositFormProps = {
  readyForTransfer: boolean
  disableTwapButton: boolean
  activateTwap: () => void
  isTransferButtonLoading: boolean
  twapAccountBalance: any
  hasEnoughBooga: boolean
  handleConsoleWithdrawal: (params: UserTwapConsoleWithdraw) => Promise<void>
  twapAccount: TwapAccount | undefined
  isWithdrawalLoading: boolean
}

const DEPOSI_FORM_BALANCE_REFETCH_INTERVAL = 30000

const DepositForm = ({
  readyForTransfer,
  disableTwapButton,
  isTransferButtonLoading,
  twapAccountBalance,
  activateTwap,
  hasEnoughBooga,
  handleConsoleWithdrawal,
  twapAccount,
  isWithdrawalLoading,
}: DepositFormProps) => {
  const { chainId, address } = useObConfig()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const setFromToken = useOBStore.use.setFromToken()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setFromToken(DEFAULT_DCA_FROM_TOKEN)
  }, [])

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId,
    refetchInterval: DEPOSI_FORM_BALANCE_REFETCH_INTERVAL,
  })
  const { data: toTokenBalance } = useTokenBalance({
    token: toToken,
    enabled: !!chainId,
    refetchInterval: DEPOSI_FORM_BALANCE_REFETCH_INTERVAL,
  })

  const { prices: usdPrices } = useTokenUsdPrices([fromToken, toToken])
  const [fromTokenUsdPrice, toTokenUsdPrice] = [usdPrices?.[0], usdPrices?.[1]]

  const fromTokenConversionRate = useMemo(
    () =>
      fromTokenUsdPrice && toTokenUsdPrice
        ? fromTokenUsdPrice / toTokenUsdPrice
        : undefined,
    [fromTokenUsdPrice, toTokenUsdPrice],
  )

  const toTokenConversionRate = useMemo(
    () => (fromTokenConversionRate ? 1 / fromTokenConversionRate : undefined),
    [fromTokenConversionRate],
  )

  return (
    <>
      <ObCard
        containerClasses="max-w-[410px] lg:min-w-[500px] lg:max-w-[500px] xl:min-w-[560px] xl:max-w-[560px] "
        contentClasses="border-none"
        content={
          <>
            <FormHeader
              title="Deposit"
              description={`Deposited: ${formatBigIntTokenAmount(twapAccountBalance?.value, fromToken.decimals, fromToken.symbol, true)}`}
              endAdornment={
                <div className="  flex justify-between gap-3 items-center">
                  {twapAccountBalance?.value ? (
                    <Button
                      isLoading={isWithdrawalLoading}
                      onClick={() =>
                        handleConsoleWithdrawal({
                          eoa: address,
                          token: fromToken.address,
                          amount: twapAccountBalance?.value!,
                          consoleAddress: twapAccount?.consoleAddress!,
                          chainId: chainId!,
                        })
                      }
                      size="sm"
                      className="text-[13px] px-3! w-[85px]! min-w-[85px]!"
                      loaderSize={24}
                    >
                      Withdraw
                    </Button>
                  ) : null}
                  <TwapSettings />
                </div>
              }
            />
            <div className="flex flex-col w-full items-center gap-2">
              <DcaTokenAmountControl
                type={TokenAmountControlTypes.Pay}
                price={fromTokenConversionRate}
                usdPrice={fromTokenUsdPrice}
                token={fromToken}
                label={DCA_CONTROL_LABELS[DcaControlTypes.Allocate]}
                pairToken={toToken}
                tokenBalance={fromTokenBalance}
                tokenSelectDisabled={isFrozenTradeData}
              />
              <ReverseTwapDirection />
              <DcaTokenAmountControl
                type={TokenAmountControlTypes.Receive}
                price={toTokenConversionRate}
                usdPrice={toTokenUsdPrice}
                token={toToken}
                label={DCA_CONTROL_LABELS[DcaControlTypes.Buy]}
                pairToken={fromToken}
                tokenBalance={toTokenBalance}
                hideValue
                tokenSelectDisabled={isFrozenTradeData}
                isHideSlider
              />
            </div>
            <div className="flex flex-row  justify-between mb-4 gap-4">
              <FrequencyField />
              <QuantityField />
            </div>
            <DepositDetails />
            <TwapButton
              disableTwapButton={
                (disableTwapButton && !readyForTransfer) || isWithdrawalLoading
              }
              isLoading={isTransferButtonLoading && !isWithdrawalLoading}
              handleClick={activateTwap}
              hasEnoughBooga={hasEnoughBooga}
            />
          </>
        }
      />
      <TokenSelectDialog isTwap />
    </>
  )
}

export default DepositForm
