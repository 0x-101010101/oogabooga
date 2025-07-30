import Image from 'next/image'
import { LIQUIDITY_PROVIDERS_LOGO } from '@/lib/constants/constants'
import type { PriceDiff } from '@/lib/types'
import { formatSourceName, formatUsd } from '@/lib/utils'

type ComparisonTabProps = {
  priceDiff: PriceDiff
  curPriceDiff: PriceDiff
  onClick: (liquidityProvider: PriceDiff) => void
}

const ComparisonTab = ({
  curPriceDiff,
  priceDiff,
  onClick,
}: ComparisonTabProps) => {
  return (
    <div
      onClick={() => onClick?.(priceDiff)}
      className={`${priceDiff.source === curPriceDiff.source ? 'bg-[#595959]' : ''} gap-1 min-w-[110px] text-white py-[8px] px-[12px]  flex flex-row justify-between hover:bg-[#595959] cursor-pointer`}
    >
      <div>
        <p className="text-[10px]">vs. {formatSourceName(priceDiff.source)}</p>
        <p className="text-[15px] ">{formatUsd(priceDiff.usdPriceDiff)}</p>
      </div>
      <Image
        src={LIQUIDITY_PROVIDERS_LOGO[priceDiff.source]}
        alt="Logo"
        width={25}
        height={25}
      />
    </div>
  )
}

export default ComparisonTab
