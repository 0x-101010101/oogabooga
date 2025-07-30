import Image from 'next/image'
import { LIQUIDITY_PROVIDERS_LOGO } from '@/lib/constants/constants'
import { formatSourceName, formatUsd } from '@/lib/utils'

type ComparisonItemProps = {
  liquidityProvider: string
  priceDiff: number
}

const ComparisonItem = ({
  priceDiff,
  liquidityProvider,
}: ComparisonItemProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <div className="flex flex-row gap-1 mb-[10px]">
        <Image
          src={LIQUIDITY_PROVIDERS_LOGO[liquidityProvider]}
          alt="Logo"
          width={20}
          height={20}
        />
        <p className="text-[12px]">vs. {formatSourceName(liquidityProvider)}</p>
      </div>
      <Image
        src={`/success-bera-${liquidityProvider.toLowerCase()}.png`}
        alt="Success bear"
        width={92}
        height={117}
      />
      <p className="text-[16px] font-semibold">Ooga Booga Savings</p>

      <p className="text-[40px] font-bold text-[#38A326]">
        {priceDiff > 0 ? formatUsd(priceDiff) : '$0'}
      </p>
    </div>
  )
}

export default ComparisonItem
