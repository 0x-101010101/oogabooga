import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { getNumberFromBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { debounce } from 'lodash'
import { useMemo } from 'react'

type SubmitSwapButtonProps = {
  handleClick: () => void
  isSwapPossible: boolean
  isLoading: boolean
  disableSwapButton: boolean
  isTradingCompetition?: boolean
}

const SubmitSwapButton = ({
  handleClick,
  isLoading,
  isSwapPossible,
  disableSwapButton,
  isTradingCompetition,
}: SubmitSwapButtonProps) => {
  const swapForm = useSwapFormContext()
  const { address, chainId } = useObConfig()

  const fromToken = useOBStore.use.fromToken()

  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const toTokenAmount = swapForm.watch('toTokenAmount')

  const { data } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId,
    isTradingCompetition,
  })

  const isEnoughBalance = useMemo(() => {
    if (!data) return false
    if (!fromTokenAmount) return true

    const fromTokenBalance = getNumberFromBigIntTokenAmount(
      data.value,
      data.decimals,
    )
    return fromTokenBalance >= Number(fromTokenAmount)
  }, [data, fromTokenAmount])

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
  ])

  const debouncedHandleClick = debounce(handleClick, 200)

  if (!address || !chainId)
    return <ObConnectButton buttonClassName="h-[46px]" fullWidth />

  return (
    <Button
      onClick={debouncedHandleClick}
      disabled={isSwapButtonDisabled}
      className="w-full text-accent-foreground"
      isLoading={isLoading && isEnoughBalance}
    >
      {swapButtonText}
    </Button>
  )
}

export default SubmitSwapButton
