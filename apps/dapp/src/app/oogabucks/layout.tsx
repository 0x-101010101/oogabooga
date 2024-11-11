import { CONFIG } from '@/config/env'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Ooga Bucks campaign',
  description:
    'Get rewards for tweeting about Ooga Booga - Berachain’s Native Liquidity Aggregator',
  metadataBase: new URL(CONFIG.OB_URL),
  openGraph: {
    description:
      'Get rewards for tweeting about Ooga Booga - Berachain’s Native Liquidity Aggregator',
    title: 'Ooga Bucks campaign',
    images: [
      {
        url: '/ooga-bucks-social-preview.png',
        width: 1200,
        height: 630,
        alt: 'Ooga Bucks',
      },
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    description:
      'Get rewards for tweeting about Ooga Booga - Berachain’s Native Liquidity Aggregator',
    title: 'Ooga Bucks campaign',
    images: ['/ooga-bucks-social-preview.png'],
  },
}

export default function OogaBucksLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return <>{children}</>
}
