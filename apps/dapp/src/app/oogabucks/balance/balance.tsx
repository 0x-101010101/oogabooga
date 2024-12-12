import Redeem from '@/app/oogabucks/balance/redeem'
import ObWrapper from '@/app/oogabucks/ob-wrapper'
import AddToWallet from '@/components/add-to-wallet/add-to-wallet'
import Confetti from '@/components/confeti/confetti'
import { Skeleton } from '@/components/ui/skeleton'
import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { formatBigIntTokenAmount } from '@/lib/utils'
import Image from 'next/image'

const Balance = () => {
  const { chainId } = useObConfig()
  const { data, isFetching } = useTokenBalance({
    token: CONFIG.OOGA_BUCK,
    enabled: !!chainId,
  })

  return (
    <ObWrapper className="w-full md:w-[560px] flex !flex-col !gap-4">
      <h4 className="text-white font-medium text-[21px] md:text-[26px] w-full text-center">
        Convert Ooga Bucks 1:1 for USDC {'  '}
        <Image
          src="/token-logos/usdc-arbitrum.png"
          alt="USDC Arbitrum"
          width={32}
          height={32}
          className="mt-[-6px]"
        />
      </h4>
      <div className="min-w-[320px] flex flex-col md:flex-row gap-1 justify-between items-center pb-[8px]  w-full">
        <div className="flex flex-col justify-center lg:justify-between w-full items-center lg:items-start">
          <div className="flex flex-row gap-2">
            <p className="text-[#787878] text-[14px] font-medium">
              Ooga Bucks Balance
            </p>
            <AddToWallet
              address={CONFIG.OOGA_BUCK}
              decimals={18}
              symbol="OOGABUCK"
            />
          </div>
          <div className="flex flex-row gap-1 items-center">
            <Image
              src="/token-logos/oogabucks.png"
              alt="Ooga Bucks"
              width={25}
              height={25}
            />{' '}
            <p className="font-medium text-white text-[26px]">
              {isFetching ? (
                <Skeleton className="h-[35px] w-[100px]" />
              ) : (
                formatBigIntTokenAmount(data?.value, data?.decimals)
              )}
            </p>
          </div>
        </div>
        <Redeem />
      </div>
      <Confetti />
    </ObWrapper>
  )
}

export default Balance
