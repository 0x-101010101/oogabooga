import Image from 'next/image'
import ObCard from '@/components/ob-card/ob-card'

const DcaFormBanner = () => {
  return (
    <ObCard
      containerClasses="max-w-[410px] lg:min-w-[1008px] lg:max-w-[1008px] xl:min-w-[1128px] xl:max-w-[1128px]"
      contentClasses="border-none py-4"
      content={
        <div className="flex flex-row w-full gap-4 items-center">
          <div className="flex flex-col justify-between items-start">
            <div className="max-w-[550px] flex flex-row justify-between gap-4 items-center">
              <div>
                <p className="text-[26px] font-medium leading-[26px] mb-1">
                  TWAP
                </p>
                <p className="text-[13px] ">
                  TWAP execution adapts to market conditions in real-time—aiming
                  for optimal fills, smooth price averaging, and minimal
                  slippage.
                </p>
              </div>
              <Image
                src="/twap-bera.png"
                alt="TWAP bera"
                height={120}
                width={120}
              />
            </div>
          </div>
        </div>
      }
    />
  )
}

export default DcaFormBanner
