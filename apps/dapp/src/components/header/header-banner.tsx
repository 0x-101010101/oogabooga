import { HEADER_BANNERS } from '@/components/header/constant'
import { getBannerType } from '@/components/header/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

const HeaderBanner = () => {
  const setShowBanner = useOBPersistedStore.use.setIsShowBanner()
  const isShowBanner = useOBPersistedStore.use.isShowBanner()

  const pathName = usePathname()
  const bannerType = getBannerType(pathName)

  if (!bannerType || !isShowBanner[bannerType]) return null

  return (
    <div className="bg-primary h-[30px] px-3 flex flex-row justify-between">
      <p className="leading-[30px] text-[13px]">{HEADER_BANNERS[bannerType]}</p>

      <Image
        width={17}
        height={17}
        alt="close"
        src="/icons/competition/close.svg"
        className="leading-[30px] text-[13px] cursor-pointer hover:opacity-60"
        onClick={() => setShowBanner(bannerType, false)}
      />
    </div>
  )
}

export default HeaderBanner
