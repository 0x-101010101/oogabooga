import { useMemo } from 'react'
import type { MetaAggTradeData } from '@/app/meta-aggregator/hooks/use-meta-agg-trade-data'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import type { TradeData } from '@/hooks/trade-data/use-trade-data'
import { useFeeAmount } from '@/hooks/use-fee-amount'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { TRADE_INFO_TOOlTIPS } from '@/lib/constants/constants'
import {
  formatBigIntTokenAmount,
  formatPriceImpact,
  formatUsd,
  roundAmount,
} from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { Skeleton } from '../ui/skeleton'

type TradeInfoProps = {
  obTradeData?: TradeData
  metaAggTradeData?: MetaAggTradeData
  estimatedGasCost: number | undefined
  isLoading: boolean
}

const MIN_GAS_COST = 0.00001
const BASIS_POINTS = 10000
const PERCENTAGE_TO_BASIS_POINTS = 100

const TradeInfo = ({
  obTradeData,
  metaAggTradeData,
  estimatedGasCost,
  isLoading,
}: TradeInfoProps) => {
  const tradeData = useMemo(
    () => obTradeData ?? metaAggTradeData,
    [obTradeData, metaAggTradeData],
  )
  const swapForm = useSwapFormContext()
  const toTokenStyledAmount = swapForm.watch('toTokenStyledAmount')

  const slippage = useOBPersistedStore.use.slippage()
  const toToken = useOBStore.use.toToken()

  const isRefreshing = useOBStore.use.isRefreshing()

  const isTokenAmount = !!toTokenStyledAmount && toTokenStyledAmount !== '0'

  const priceImpact = isTokenAmount ? Number(tradeData?.priceImpact) : undefined

  const minAmountOut = tradeData?.hasExecutionArgs
    ? formatBigIntTokenAmount(
        tradeData?.routerArgs?.swapTokenInfo.outputMin,
        toToken.decimals,
        toToken.symbol,
        true,
      )
    : formatBigIntTokenAmount(
        tradeData?.assumedAmountOut
          ? (tradeData.assumedAmountOut *
              BigInt(
                BASIS_POINTS - Number(slippage) * PERCENTAGE_TO_BASIS_POINTS,
              )) /
              BigInt(BASIS_POINTS)
          : 0n,
        toToken.decimals,
        toToken.symbol,
        true,
      )

  const { feeAmount } = useFeeAmount({
    amountOutFee: tradeData?.amountOutFee ?? 0n,
  })

  const gasCost = estimatedGasCost
    ? isTokenAmount && estimatedGasCost > MIN_GAS_COST
      ? `$${roundAmount(estimatedGasCost)}`
      : `<$${MIN_GAS_COST}`
    : '-'

  const isFetching = isRefreshing || isLoading

  return (
    <div className="py-2 w-full text-[10px] text-mainblack-foreground flex flex-col gap-2 mb-3">
      {slippage && (
        <div className="flex justify-between">
          <div className="flex flex-row gap-1 items-center">
            <p>Slippage tolerance</p>
            <InfoTooltip
              text={TRADE_INFO_TOOlTIPS.SLIPPAGE_TOLERANCE}
              size={12}
            />
          </div>
          <p>
            {slippage}% {slippage === '0.5' ? '(auto)' : ''}
          </p>
        </div>
      )}
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Price impact</p>{' '}
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.PRICE_IMPACT} size={12} />
        </div>
        {isFetching ? (
          <Skeleton className="w-[40px] h-[15px]" />
        ) : (
          <p>{formatPriceImpact(priceImpact)}</p>
        )}
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Min. amount out</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.MIN_AMOUNT_OUT} size={12} />
        </div>

        {isFetching ? (
          <Skeleton className="w-[40px] h-[15px]" />
        ) : (
          <p>{isTokenAmount ? minAmountOut : '-'}</p>
        )}
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Gas fee</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.GAS_FEES} size={12} />
        </div>
        {isFetching ? (
          <Skeleton className="w-[40px] h-[15px]" />
        ) : (
          <p>{gasCost}</p>
        )}
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Fee</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.FEES} size={12} />
        </div>
        {isFetching ? (
          <Skeleton className="w-[40px] h-[15px]" />
        ) : (
          <p>{formatUsd(feeAmount)}</p>
        )}
      </div>
    </div>
  )
}

export default TradeInfo
