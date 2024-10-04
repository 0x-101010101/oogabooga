import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useFeeAmount } from '@/hooks/use-fee-amount'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import type { TradeData } from '@/hooks/use-trade-data'
import { TRADE_INFO_TOOlTIPS } from '@/lib/constants'
import {
  formatBigIntTokenAmount,
  formatPercent,
  formatUsd,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'

type TradeInfoProps = {
  tradeData?: TradeData
}

const TradeInfo = ({ tradeData }: TradeInfoProps) => {
  const swapForm = useSwapFormContext()

  const slippage = swapForm.watch('slippage')
  const toToken = useOBStore.use.toToken()

  const priceImpact = useMemo(
    () => -1 * Number(tradeData?.priceImpact),
    [tradeData?.priceImpact],
  )

  const minAmountOut = useMemo(
    () =>
      tradeData?.hasExecutionArgs
        ? tradeData?.routerArgs?.swapTokenInfo.outputMin
        : undefined,
    [tradeData],
  )

  const { estimatedGasCost, isHighFluctuation } = useEstimateGasCost(
    tradeData?.hasExecutionArgs && tradeData.routerArgs
      ? {
          to: tradeData.routerAddr,
          data: tradeData.routerArgs.txdata,
          value: tradeData.routerArgs.value
            ? tradeData.routerArgs.value
            : undefined,
        }
      : undefined,
  )

  const { feeAmount } = useFeeAmount({
    amountOutFee: tradeData?.amountOutFee ?? 0n,
  })

  return (
    <div className="py-2 w-full text-[10px] text-mainblack-foreground flex flex-col gap-2 mb-3">
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Price impact</p>{' '}
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.PRICE_IMPACT} size={12} />
        </div>
        <p>{(priceImpact > 0 ? '+' : '') + formatPercent(priceImpact)}</p>
      </div>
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
            {slippage}% {slippage === 0.5 ? '(auto)' : ''}
          </p>
        </div>
      )}
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Min. amount out</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.MIN_AMOUNT_OUT} size={12} />
        </div>
        <p>
          {minAmountOut
            ? formatBigIntTokenAmount(
                minAmountOut,
                toToken.decimals,
                toToken.symbol,
                true,
              )
            : '-'}
        </p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Gas fee</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.GAS_FEES} size={12} />
        </div>
        <p>{estimatedGasCost ? `$${roundAmount(estimatedGasCost)}` : '-'}</p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p>Fee</p>
          <InfoTooltip text={TRADE_INFO_TOOlTIPS.FEES} size={12} />
        </div>
        <p>{formatUsd(feeAmount)}</p>
      </div>
      {isHighFluctuation && (
        <div className="text-red-500 text-[10px]">
          High network activity may increase gas fees. Increase slippage
          tolerance for better transaction success.
        </div>
      )}
    </div>
  )
}

export default TradeInfo
