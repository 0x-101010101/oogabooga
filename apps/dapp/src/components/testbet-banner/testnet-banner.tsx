import ObWrapper from '@/components/ob-wrapper/ob-wrapper'
import { berachainMainnet } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { usePageSize } from '@/hooks/use-page-size'
import Image from 'next/image'

const TestnetBanner = () => {
  const { chainId } = useObConfig()

  const { isMobile } = usePageSize()

  if (!chainId || chainId === berachainMainnet.id) return null

  return (
    <div className="flex flex-row w-fit lg:mx-[10px] mt-2 max-w-[410px] lg:max-w-full ml-[5px]">
      <ObWrapper className="w-full !flex-row justify-start items-start !gap-3 !p-2 !px-3  rounded-lg relative">
        <Image
          src="/icons/large-info-icon.png"
          alt="Magic bear"
          width={45}
          height={45}
        />
        <div className="flex flex-col">
          <p className="text-[15px] font-medium mb-1 text-white">
            Testnet Environment
          </p>
          <p className="text-[13px] font-normal text-[#787878] max-w-[650px] lg:mr-[100px]">
            You are currently on the Testnet! Use this environment for testing
            purposes only.
          </p>
        </div>
        {!isMobile && (
          <Image
            src="/icons/magic-bera.png"
            alt="Magic bear"
            width={91}
            height={80}
            className="absolute right-0 bottom-0"
          />
        )}
      </ObWrapper>
    </div>
  )
}

export default TestnetBanner
