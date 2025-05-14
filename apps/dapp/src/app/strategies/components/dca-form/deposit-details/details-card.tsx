import { useDcaFormContext } from '@/app/strategies/hooks/use-dca-form-context'
import { DCA_EPSILON } from '@/app/strategies/lib/constants'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { formatWithSpaces, roundAmount } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'

const DetailsCard = () => {
  const fromToken = useOBStore.use.fromToken()
  const dcaForm = useDcaFormContext()

  const amount = dcaForm.watch('fromTokenAmount')
  const quantity = dcaForm.watch('quantity')
  const frequency = dcaForm.watch('frequency')
  const frequencyType = dcaForm.watch('frequencyType')
  const slippage = useOBPersistedStore.use.slippage()

  const { prices: usdPrices } = useTokenUsdPrices([fromToken])

  const feeEstimate = useMemo(() => {
    const totalfee = String(
      roundAmount((0.025 * Number(amount)) / Number(quantity)),
    )

    return String(Number(totalfee) / (usdPrices?.[0]! ?? 1))
  }, [quantity, amount, usdPrices])

  return (
    <div className="py-2 w-full text-[10px] text-mainblack-foreground flex flex-col gap-2 px-1">
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p className=" text-[13px]">Allocate total</p>
        </div>
        <p className=" text-[13px] font-light">
          {formatWithSpaces(String(roundAmount(Number(amount))))}{' '}
          {fromToken.symbol}
        </p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p className=" text-[13px]">Allocate per order</p>
        </div>
        <p className="text-[13px] font-light">
          {formatWithSpaces(
            String(roundAmount(Number(amount) / Number(quantity), 3)),
          )}{' '}
          {fromToken.symbol}
        </p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p className=" text-[13px]">Order interval</p>
        </div>
        <p className="text-[13px] font-light">
          {frequency} {frequencyType}
        </p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p className=" text-[13px]">
            Fee{' '}
            <InfoTooltip
              text="The fee is calculated as the sum 0.25% on each twap trade. Gas fees are covered by the automation and not charged to users."
              size={12}
            />
          </p>
        </div>
        <p className=" text-[13px] font-light">
          {Number(feeEstimate) < DCA_EPSILON
            ? '<$0.001'
            : `$${formatWithSpaces(String(roundAmount(String(feeEstimate), 3)))}`}
        </p>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-row gap-1 items-center">
          <p className="text-[13px]">Slippage</p>
        </div>
        <p className=" text-[13px] font-light">{slippage}%</p>
      </div>
    </div>
  )
}

export default DetailsCard
