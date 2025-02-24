'use client'

import HighPriceImpactAlert from '@/components/high-price-impact-alert/high-price-impact-alert'
import ObCard from '@/components/ob-card/ob-card'
import ReverseSwapDirection from '@/components/reverse-swap-direction/reverse-swap-direction'
import SubmitSwapButton from '@/components/submit-swap-button/submit-swap-button'
import SwapSettings from '@/components/swap-settings/swap-settings'
import SwapTokenAmountControl from '@/components/swap-token-amount-control/swap-token-amount-control'
import { TokenSelectDialog } from '@/components/token-select/token-select-dialog'
import TradeInfo from '@/components/trade-info/trade-info'
import { useFeeExceedsAmount } from '@/hooks/use-fee-exceeds-amount'
import { useFillFormWithSearchParams } from '@/hooks/use-fill-form-with-search-params'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePersistedSlippage } from '@/hooks/use-persisted-slippage'
import { useSwap } from '@/hooks/use-swap'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import type { TradeData } from '@/hooks/use-trade-data'
import {
  FEE_EXCEEDS_AMOUNT_MESSAGE,
  HIGH_PRICE_IMPACT_VALUE,
} from '@/lib/constants'
import { TokenAmountControlTypes } from '@/lib/types'
import {
  formatBigIntTokenAmount,
  formatWithSpaces,
  getConversionRates,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'

type SwapFormProps = {
  tradeData: TradeData
  isTradeDataLoading?: boolean
  gasEstimation: {
    estimatedGasCost: number | undefined
    estimatedGasAmount: bigint | undefined
    isFetching: boolean
    errors: Error[]
    isHighFluctuation: boolean
    isTransactionPreparing: boolean
  }
  isFetching: boolean
}

const SwapForm = ({
  tradeData,
  isTradeDataLoading,
  gasEstimation,
  isFetching,
}: SwapFormProps) => {
  const swapForm = useSwapFormContext()
  useFillFormWithSearchParams()
  usePersistedSlippage()

  const { chainId } = useObConfig()

  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const { prices: usdPrices } = useTokenUsdPrices([fromToken, toToken])
  const [fromTokenUsdPrice, toTokenUsdPrice] = [usdPrices?.[0], usdPrices?.[1]]

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId,
  })
  const { data: toTokenBalance } = useTokenBalance({
    token: toToken,
    enabled: !!chainId,
  })

  const [fromTokenConversionRate, toTokenConversionRate] = useMemo(() => {
    if (!tradeData) return [undefined, undefined]

    return getConversionRates(
      tradeData?.swapPrice ?? 0,
      fromToken.decimals,
      toToken.decimals,
    )
  }, [fromToken.decimals, toToken.decimals, tradeData])

  const {
    isSufficientAllowance,
    handleSwap,
    isPending,
    disableSwapButton,
    isAskForAllowancePending,
    isAllowanceFetching,
  } = useSwap({
    tradeData,
    estimatedGasAmount: gasEstimation.estimatedGasAmount,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (tradeData?.assumedAmountOut) {
      const toTokenAmountValue = Number(
        formatBigIntTokenAmount(tradeData?.assumedAmountOut, toToken.decimals),
      )

      const toTokenAmount = toTokenAmountValue
        ? toTokenAmountValue.toFixed(6)
        : ''
      swapForm.setValue('toTokenAmount', toTokenAmount)
      swapForm.setValue('toTokenStyledAmount', formatWithSpaces(toTokenAmount))
    } else {
      swapForm.setValue('toTokenAmount', '')
      swapForm.setValue('toTokenStyledAmount', '')
    }
  }, [tradeData?.assumedAmountOut, toToken.decimals])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!fromTokenAmount || fromTokenAmount === '0') {
      swapForm.setValue('toTokenAmount', '')
      swapForm.setValue('fromTokenStyledAmount', '0')
    }
  }, [fromTokenAmount])

  const isHighPriceImpact = useMemo(
    () => Number(tradeData?.priceImpact) > HIGH_PRICE_IMPACT_VALUE,
    [tradeData],
  )

  const { isFeesExceedAmountError } = useFeeExceedsAmount({
    tokenBalance: fromTokenBalance,
  })

  const isTradingDataLoading =
    isAllowanceFetching ||
    isAskForAllowancePending ||
    isPending ||
    (isSufficientAllowance &&
      (gasEstimation.isFetching ||
        (!gasEstimation.isFetching && !gasEstimation.estimatedGasAmount))) ||
    (isSufficientAllowance &&
      (!!isTradeDataLoading || gasEstimation.isTransactionPreparing)) ||
    isFetching

  return (
    <>
      <ObCard
        containerClasses="max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px] "
        contentClasses="pb-11"
        header="Swap"
        headerEndAdornment={<SwapSettings />}
        content={
          <div className="flex flex-col w-full items-center gap-2">
            <SwapTokenAmountControl
              price={fromTokenConversionRate}
              usdPrice={fromTokenUsdPrice}
              token={fromToken}
              type={TokenAmountControlTypes.Pay}
              pairToken={toToken}
              errorMessage={
                isFeesExceedAmountError
                  ? FEE_EXCEEDS_AMOUNT_MESSAGE
                  : swapForm.formState.errors.fromTokenAmount?.message
              }
              isFetching={isTradeDataLoading || isFetching}
              tokenBalance={fromTokenBalance}
              disabled={isFrozenTradeData}
              tokenSelectDisabled={isFrozenTradeData}
            />
            <ReverseSwapDirection />
            <SwapTokenAmountControl
              price={toTokenConversionRate}
              usdPrice={toTokenUsdPrice}
              token={toToken}
              type={TokenAmountControlTypes.Receive}
              disabled
              pairToken={fromToken}
              errorMessage={swapForm.formState.errors.toTokenAmount?.message}
              isFetching={isTradeDataLoading || isFetching}
              tokenBalance={toTokenBalance}
              tokenSelectDisabled={isFrozenTradeData}
            />
          </div>
        }
        footer={
          <>
            <TradeInfo
              tradeData={tradeData}
              estimatedGasCost={gasEstimation.estimatedGasCost}
              isHighFluctuation={gasEstimation.isHighFluctuation}
              isLoading={isTradeDataLoading || isFetching}
            />
            {isHighPriceImpact && <HighPriceImpactAlert />}
            <SubmitSwapButton
              handleClick={handleSwap}
              isSwapPossible={isSufficientAllowance}
              isLoading={
                isTradingDataLoading || isTradeDataLoading || isFetching
              }
              disableSwapButton={disableSwapButton}
              fromTokenBalance={fromTokenBalance}
            />
          </>
        }
      />
      <TokenSelectDialog />
    </>
  )
}

export default SwapForm
