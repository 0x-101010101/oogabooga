import { OB_LEDGER_DESCRIPTION } from '@/app/competition/constant'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import { getExplorerLink } from '@/lib/utils'
import Image from 'next/image'
import Link from 'next/link'

const CompetitionMessage = () => {
  const { isMobile } = usePageSize()
  const { chainId } = useObConfig()
  return (
    <div className="flex flex-row w-full lg:mx-[15px]">
      <ObWrapper className="w-full flex-col justify-start items-start !gap-0 !p-2 !px-3  rounded-lg relative">
        <p className="text-[15px] font-medium mb-1 text-[#F5C142]">
          Trade-A-Thon Only Trading{' '}
          <Image src="/icons/star.svg" alt="icon" width={20} height={20} />
        </p>
        <p className="text-[13px] font-normal text-textSecondary max-w-[650px]">
          All trades are for Trade-A-Thon purposes only and use tokens accounted
          for on the{' '}
          <Link
            href={getExplorerLink(
              CONFIG.TRADING_LEDGER_CONTRACT,
              'address',
              chainId,
            )}
            target="_blank"
            className="underline hover:text-white"
          >
            OBLedger
          </Link>
          <InfoTooltip size={15} text={OB_LEDGER_DESCRIPTION} /> contract, and
          will not appear in your EOA.
        </p>
        {!isMobile && (
          <Image
            src="/icons/competition/flying-bera.png"
            alt="flying bear"
            width={110}
            height={76}
            className="absolute right-0 bottom-0"
          />
        )}
      </ObWrapper>
    </div>
  )
}

export default CompetitionMessage
