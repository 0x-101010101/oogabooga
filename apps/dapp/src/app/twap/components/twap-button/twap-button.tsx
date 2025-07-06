import { debounce } from 'lodash'
import { useMemo } from 'react'
import { formatUnits } from 'viem'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { useTwapBalance } from '@/hooks/twap/use-twap-balance'
import { useTwapFrequencyAmounts } from '@/hooks/twap/use-twap-frequency-amounts'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useDcaFormContext } from '../../hooks/use-dca-form-context'
import { TwapButtonText } from '../../lib/constants'

type SubmitTwapButtonProps = {
  handleClick: () => void
  isLoading: boolean
  disableTwapButton: boolean
  hasEnoughBooga: boolean
}

const TwapButton = ({
  handleClick,
  isLoading,
  disableTwapButton,
  hasEnoughBooga,
}: SubmitTwapButtonProps) => {
  const dcaForm = useDcaFormContext()
  const fromToken = useOBStore.use.fromToken()
  const isRefreshing = useOBStore.use.isRefreshing()
  const styledTokenAmount = dcaForm.watch('styledFromTokenAmount')

  const { prices: usdPrices } = useTokenUsdPrices([fromToken])
  const {
    quantity,
    frequency,
    fromTokenAmount,
    perIterationAmount,
    totalAmount,
  } = useTwapFrequencyAmounts(fromToken)

  const usdValue = useMemo(
    () =>
      Number(formatUnits(perIterationAmount, fromToken.decimals) || 0) *
      (usdPrices?.[0]! || 0),
    [perIterationAmount, usdPrices, fromToken.decimals],
  )

  const { address, chainId } = useObConfig()
  const { data: balance, twapAccount } = useTwapBalance(fromToken)
  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId,
  })

  const isInsufficientBalance = useMemo(() => {
    return (
      balance &&
      fromTokenBalance &&
      balance.value < BigInt(totalAmount) &&
      fromTokenBalance.value < BigInt(totalAmount)
    )
  }, [balance, fromTokenBalance, totalAmount])

  const hasTypedAmount = useMemo(() => {
    if (styledTokenAmount === '') return false
    if (
      !fromTokenAmount ||
      Number(fromTokenAmount) <= 0 ||
      Number.isNaN(Number(fromTokenAmount))
    ) {
      return false
    }
    return true
  }, [fromTokenAmount, styledTokenAmount])

  const swapButtonText = useMemo(() => {
    if (!hasEnoughBooga) {
      return TwapButtonText.InsufficientBoogaBalance
    }
    if (!frequency) {
      return TwapButtonText.SpecifyTwapFrequency
    }
    if (!quantity) {
      return TwapButtonText.SpecifyOrderQuantity
    }
    if (!twapAccount?.consoleAddress) {
      return TwapButtonText.DeployTwapAccount
    }
    if (!hasTypedAmount) {
      return TwapButtonText.EnterAmount
    }
    if (usdValue < 1) {
      return TwapButtonText.AmountTooLow
    }
    if (isInsufficientBalance) {
      return TwapButtonText.InsufficientWalletBalance
    }
    const needsDeposit = balance && balance.value < BigInt(totalAmount)
    if (needsDeposit) {
      const totalAmountStr = formatBigIntTokenAmount(
        BigInt(totalAmount) - balance.value,
        fromToken.decimals,
        undefined,
        true,
        6,
      )

      return `${TwapButtonText.Deposit} ${totalAmountStr} ${fromToken.symbol}`
    }
    return TwapButtonText.ActivateTwap
  }, [
    hasEnoughBooga,
    frequency,
    quantity,
    twapAccount,
    hasTypedAmount,
    usdValue,
    isInsufficientBalance,
    balance,
    totalAmount,
    fromToken.decimals,
    fromToken.symbol,
  ])

  const isSwapButtonDisabled = useMemo(() => {
    if (!hasEnoughBooga || !quantity || !frequency) {
      return true
    }
    if (!twapAccount?.consoleAddress) return false
    if (!hasTypedAmount) return true
    if (usdValue < 1) return true
    if (isInsufficientBalance) return true
    return disableTwapButton || !fromToken
  }, [
    hasEnoughBooga,
    twapAccount,
    usdValue,
    disableTwapButton,
    fromToken,
    quantity,
    frequency,
    isInsufficientBalance,
    hasTypedAmount,
  ])

  const debouncedHandleClick = debounce(handleClick, 200)

  if (!address || !chainId) {
    return <ObConnectButton buttonClassName="h-[46px] mt-4" fullWidth />
  }

  return (
    <div className="flex flex-col items-center">
      <Button
        onClick={debouncedHandleClick}
        disabled={isSwapButtonDisabled}
        className="w-full text-accent-foreground mt-4"
        isLoading={isLoading || isRefreshing}
      >
        {swapButtonText}
      </Button>
      {styledTokenAmount && usdValue < 1 && (
        <p className="text-red-500 text-xs mt-2 text-center">
          Minimum order size must be greater than $1.
        </p>
      )}
    </div>
  )
}

export default TwapButton
