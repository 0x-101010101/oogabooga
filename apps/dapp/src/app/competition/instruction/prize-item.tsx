import { usePageSize } from '@/hooks/use-page-size'
import { DEFAULT_TO_TOKEN } from '@/lib/constants'
import Image from 'next/image'

const PrizeItem = ({ place, prize }: { place: string; prize: string }) => {
  const { isMobile } = usePageSize()
  return (
    <div>
      <div className="relative">
        <Image src="/c-prize.png" alt="bear" width={200} height={200} />
        <p className="audiowide-regular text-[12px] md:text-[15px] absolute top-[45%] text-center w-full leading-[21px] text-[#4E4733]">
          {!isMobile && 'Place'}
          {!isMobile && <br />}
          {place}
        </p>
      </div>
      <div className="flex flex-row gap-1 flex-shrink-0 items-center justify-center">
        <Image
          src={DEFAULT_TO_TOKEN.tokenURI}
          alt="bear"
          width={20}
          height={20}
          className=""
        />
        <p className="text-white text-[13px] md:text-[20px] font-medium">
          {prize} {!isMobile && ' HONEY'}
        </p>
      </div>
    </div>
  )
}

export default PrizeItem
