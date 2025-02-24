import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { getNumberFromBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { debounce } from 'lodash'
import { useMemo } from 'react'
import type { GetBalanceData } from 'wagmi/query'

type SubmitSwapButtonProps = {
  handleClick: () => void
  isSwapPossible: boolean
  isLoading: boolean
  disableSwapButton: boolean
  fromTokenBalance: GetBalanceData | undefined
}

const SubmitSwapButton = ({
  handleClick,
  isLoading,
  isSwapPossible,
  disableSwapButton,
  fromTokenBalance,
}: SubmitSwapButtonProps) => {
  const isRefreshing = useOBStore.use.isRefreshing()

  const swapForm = useSwapFormContext()
  const { address, chainId } = useObConfig()

  const fromToken = useOBStore.use.fromToken()

  const isSimulationFailed = useOBStore.use.isSimulationFailed()

  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const toTokenAmount = swapForm.watch('toTokenAmount')

  const isEnoughBalance = useMemo(() => {
    if (!fromTokenBalance) return false
    if (!fromTokenAmount) return true

    const numBalance = getNumberFromBigIntTokenAmount(
      fromTokenBalance.value,
      fromTokenBalance.decimals,
    )
    return numBalance >= Number(fromTokenAmount)
  }, [fromTokenBalance, fromTokenAmount])

  const isSwapButtonDisabled = useMemo(
    () =>
      !fromToken ||
      !isEnoughBalance ||
      !address ||
      isLoading ||
      disableSwapButton ||
      !Number(fromTokenAmount) ||
      !Number(toTokenAmount),
    [
      fromToken,
      fromTokenAmount,
      address,
      isEnoughBalance,
      isLoading,
      disableSwapButton,
      toTokenAmount,
    ],
  )

  const swapButtonText = useMemo(() => {
    if (!toTokenAmount) return 'No routes found'

    if (isEnoughBalance) {
      if (isSwapPossible) {
        if (!Number(fromTokenAmount)) {
          return 'Enter an amount'
        }

        if (isSimulationFailed) return 'Swap Error'

        return 'Swap'
      } else {
        return 'Approve'
      }
    } else {
      return `Insufficient ${fromToken.symbol}`
    }
  }, [
    isSwapPossible,
    isEnoughBalance,
    fromToken.symbol,
    fromTokenAmount,
    toTokenAmount,
    isSimulationFailed,
  ])

  const debouncedHandleClick = debounce(handleClick, 200)

  if (!address || !chainId)
    return <ObConnectButton buttonClassName="h-[46px]" fullWidth />

  return (
    <>
      <Button
        onClick={debouncedHandleClick}
        disabled={isSwapButtonDisabled}
        className="w-full text-accent-foreground"
        isLoading={
          (isLoading &&
            isEnoughBalance &&
            !!toTokenAmount &&
            !isSimulationFailed) ||
          (isLoading &&
            !isSwapPossible &&
            isEnoughBalance &&
            !!toTokenAmount) ||
          isRefreshing
        }
      >
        {swapButtonText}
      </Button>

      {isSimulationFailed &&
        isEnoughBalance &&
        isSwapPossible &&
        !!Number(fromTokenAmount) && (
          <div className="pt-4 w-full mb-0 text-xs text-primary text-center">
            Unexpected error has occurred. Please try changing slippage, trading
            pair or retry later
          </div>
        )}
    </>
  )
}

export default SubmitSwapButton
