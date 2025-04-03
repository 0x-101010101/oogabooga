import type { HeaderBanners } from '@/components/header/constant'

export const getBannerType = (pathName: string): HeaderBanners | undefined => {
  switch (pathName) {
    case '/bond':
      return 'bonding'
    default:
      return undefined
  }
}
