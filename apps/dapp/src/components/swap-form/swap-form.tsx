'use client'

import { useEffect, useMemo } from 'react'
import type { MetaAggTradeData } from '@/app/meta-aggregator/hooks/use-meta-agg-trade-data'
import HighPriceImpactAlert from '@/components/high-price-impact-alert/high-price-impact-alert'
import ObCard from '@/components/ob-card/ob-card'
import ReverseSwapDirection from '@/components/reverse-swap-direction/reverse-swap-direction'
import SubmitSwapButton from '@/components/submit-swap-button/submit-swap-button'
import SwapSettings from '@/components/swap-settings/swap-settings'
import SwapTokenAmountControl from '@/components/swap-token-amount-control/swap-token-amount-control'
import { TokenSelectDialog } from '@/components/token-select/token-select-dialog'
import TradeInfo from '@/components/trade-info/trade-info'
import type { TradeData } from '@/hooks/trade-data/use-trade-data'
import { useFeeExceedsAmount } from '@/hooks/use-fee-exceeds-amount'
import { useFillFormWithSearchParams } from '@/hooks/use-fill-form-with-search-params'
import { useSwap } from '@/hooks/use-swap'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useSwapFormPriceData } from '@/hooks/use-swap-form-price-data'
import {
  FEE_EXCEEDS_AMOUNT_MESSAGE,
  HIGH_PRICE_IMPACT_VALUE,
} from '@/lib/constants/constants'
import { TokenAmountControlTypes } from '@/lib/types'
import { formatBigIntTokenAmount, formatWithSpaces } from '@/lib/utils'
import { useOBStore } from '@/store/store'

type SwapFormProps = {
  obTradeData?: TradeData
  metaAggTradeData?: MetaAggTradeData
  isTradeDataLoading?: boolean
  gasEstimation: {
    estimatedGasCost: number | undefined
    estimatedGasAmount: bigint | undefined
    isFetching: boolean
  }
  isFetching: boolean
  mobileNavButton?: React.ReactNode
  isMetaAggregator?: boolean
}

const SwapForm = ({
  obTradeData,
  metaAggTradeData,
  isTradeDataLoading,
  gasEstimation,
  isFetching,
  mobileNavButton,
  isMetaAggregator,
}: SwapFormProps) => {
  const tradeData = useMemo(
    () => (obTradeData ? obTradeData : metaAggTradeData),
    [obTradeData, metaAggTradeData],
  )

  useFillFormWithSearchParams()

  const swapForm = useSwapFormContext()

  const fromTokenStyledAmount = swapForm.watch('fromTokenStyledAmount')

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const disableForm = useOBStore.use.disableForm()

  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()
  const isLoadingTradeData = useOBStore.use.isLoadingTradeData()

  const {
    fromTokenUsdPrice,
    toTokenUsdPrice,
    fromTokenBalance,
    toTokenBalance,
    fromTokenConversionRate,
    toTokenConversionRate,
  } = useSwapFormPriceData({ swapPrice: tradeData?.swapPrice })

  const {
    isSufficientAllowance,
    handleSwap,
    isPending,
    disableSwapButton,
    isAskForAllowancePending,
    isAllowanceFetching,
  } = useSwap({
    obTradeData: obTradeData,
    metaAggTradeData: metaAggTradeData,
    estimatedGasAmount: gasEstimation.estimatedGasAmount,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (tradeData?.assumedAmountOut && Number(fromTokenStyledAmount) !== 0) {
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
  }, [
    tradeData?.assumedAmountOut,
    obTradeData
      ? obTradeData?.tokens[obTradeData.tokenTo]
      : metaAggTradeData?.toToken,
    fromTokenStyledAmount,
  ])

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
    (isSufficientAllowance && !!isTradeDataLoading) ||
    isFetching ||
    isLoadingTradeData

  return (
    <>
      <ObCard
        containerClasses="min-w-[300px] max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px] "
        contentClasses="pb-11"
        header="Swap"
        headerEndAdornment={
          <div className="flex flex-row gap-1">
            {mobileNavButton}
            <SwapSettings isMetaAggregator={!!isMetaAggregator} />
          </div>
        }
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
              obTradeData={obTradeData}
              metaAggTradeData={metaAggTradeData}
              estimatedGasCost={gasEstimation.estimatedGasCost}
              isLoading={isTradeDataLoading || isFetching}
            />
            {isHighPriceImpact && <HighPriceImpactAlert />}
            <SubmitSwapButton
              handleClick={handleSwap}
              isSwapPossible={isSufficientAllowance}
              isLoading={
                isTradingDataLoading || isTradeDataLoading || isFetching
              }
              disableSwapButton={disableSwapButton || disableForm}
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
