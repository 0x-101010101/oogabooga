import type { HeaderBanners } from '@/components/header/constant'

export const getBannerType = (pathName: string): HeaderBanners | undefined => {
  switch (pathName) {
    case '/competition':
      return 'tradathon'
    case '/stake':
      return 'staking'
    default:
      return undefined
  }
}
