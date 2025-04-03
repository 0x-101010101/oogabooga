import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import ObCard from '@/components/ob-card/ob-card'
import Image from 'next/image'

const RedeemXooga = () => {
  return (
    <ObCard
      containerClasses="flex flex-col flex-1 min-w-[322px] lg:min-w-[520px] xl:min-w-[520px] w-fit! max-w-[520px] m-0 overflow-y-auto sankey-scrollbar overflow-y-hidden  bg-[#1A1A1A]!"
      contentClasses="flex flex-col justify-center items-center p-2! border-none grow min-h-[180px] px-4!"
      content={
        <div className="flex flex-col lg:flex-row gap-4 h-full items-center justify-center py-2 md:py-0">
          <Image
            src="/fjord-ramen-new.png"
            alt="fjord ramen"
            width={235}
            height={120}
          />
          <div>
            <div className="flex flex-row gap-1">
              <p className="font-medium text-[20px]">Redeem xOOGA</p>
              <InfoTooltip
                textClasses="text-[13px]"
                imgClasses="mt-[3px]"
                text="xOOGA is a placeholder token, obtained from launchpads. It can be redeemed through this redemption contract for the real OOGA."
              />
            </div>
            <p className="text-[13px] flex-wrap">
              Redeem any xOOGA obtained from <br /> the Fjord and Ramen
              launchpads.
            </p>
          </div>
        </div>
      }
    />
  )
}

export default RedeemXooga
