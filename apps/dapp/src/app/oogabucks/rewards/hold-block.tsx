import ObWrapper from '@/app/oogabucks/ob-wrapper'
import Image from 'next/image'

const HoldBlock = () => {
  return (
    <div className="flex flex-row gap-4 max-w-[1280px] w-full pt-0 !mt-0 md:w-[560px]">
      <ObWrapper className="w-full !flex-row !gap-4 !items-center">
        <Image
          src="/icons/rounded-info-gray.svg"
          alt="icon"
          width={45}
          height={45}
        />
        <div>
          <p className="text-[15px] font-medium text-white">
            Hold your Ooga Bucks until $OOGA TGE
          </p>
          <p className="text-[13px] font-normal text-textSecondary">
            Your wallet will be automatically airdropped the equivalent $OOGA at
            10m FDV upon TGE with no vesting.
          </p>

          <p className="text-[13px] font-normal text-textSecondary mt-4">
            Note that Ooga Bucks are non-transferable.
          </p>
        </div>
      </ObWrapper>
    </div>
  )
}

export default HoldBlock
