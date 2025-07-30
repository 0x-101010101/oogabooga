import type { Metadata } from 'next'
import { CONFIG, DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { getFaviconMetadata } from '@/lib/favicon'
import { isBeraChain } from '@/lib/utils'

const getSocialPreviewUrl = (): string => {
  return `/social-preview${isBeraChain(DEFAULT_CHAIN_ID) ? '' : '-hl'}.png`
}

export const SITE_METADATA: Metadata = {
  title: 'Ooga Booga',
  description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
  metadataBase: new URL(CONFIG.OB_URL),
  keywords: `${DEFAULT_CHAIN.name}, Ooga Booga, oogabooga, Liquidity Aggregator, dex, defi`,
  robots: 'index, follow',
  ...getFaviconMetadata(),
  openGraph: {
    description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
    title: 'Ooga Booga',
    images: [
      {
        url: getSocialPreviewUrl(),
        width: 1200,
        height: 630,
        alt: 'Ooga Booga',
      },
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    title: 'Ooga Booga',
    description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
    images: [getSocialPreviewUrl()],
  },
}
