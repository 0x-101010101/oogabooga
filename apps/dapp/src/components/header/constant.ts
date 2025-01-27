export type HeaderBanners = 'tradathon' | 'staking'

export const HEADER_BANNERS: Record<HeaderBanners, string> = {
  tradathon:
    'The Trad-A-Thon operates under a different set of smart contracts, token balances will not appear in your wallet as usual, please read the rules carefully!',
  staking:
    'Please be aware that bArtio staking minimum and maximum periods will not be the same on Berachain mainnet. Minimum and maximum periods will be significantly longer on Berachain mainnet.',
}
