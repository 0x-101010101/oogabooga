export enum NavigationLabels {
  Trade = 'Trade',
  Stake = 'Stake',
  Explorer = 'Explorer',
  Analytics = 'Analytics',
  OogaBucks = 'Ooga Bucks',
  TradeAThon = 'Trade-A-Thon',
}

export const HEADER_NAVIGATION_LINKS = [
  { label: NavigationLabels.Trade, address: '/' },
  { label: NavigationLabels.Stake, address: '/stake' },
  { label: NavigationLabels.Explorer, address: '/explorer' },
  { label: NavigationLabels.Analytics, address: '/analytics' },
  {
    label: NavigationLabels.OogaBucks,
    address: '/oogabucks',
    imgSrc: '/token-logos/oogabucks.png',
  },
  {
    label: NavigationLabels.TradeAThon,
    address: '/competition',
    imgSrc: '/icons/competition/competition-logo.svg',
  },
]
