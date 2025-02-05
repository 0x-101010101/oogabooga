import type { HeaderBanners } from '@/components/header/constant'

export const getBannerType = (pathName: string): HeaderBanners | undefined => {
  switch (pathName) {
    case '/stake':
      return 'staking'
    default:
      return undefined
  }
}
