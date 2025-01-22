import Confetti from '@/components/confeti/confetti'
import { CONFIG } from '@/config/env'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Trade-A-Thon',
  description:
    "Trading competition with Ooga Booga Berachain's native liquidity aggregator.",
  metadataBase: new URL(CONFIG.OB_URL),
  keywords: 'trading, competition, Berachain, ooga booga',
  robots: 'index, follow',
  openGraph: {
    description:
      "Trading competition with Ooga Booga Berachain's native liquidity aggregator.",
    title: 'Trade-A-Thon',
    images: [
      {
        url: '/social-preview.png',
        width: 1200,
        height: 630,
        alt: 'Trade-A-Thon',
      },
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    description:
      "Trading competition with Ooga Booga Berachain's native liquidity aggregator.",
    title: 'Trade-A-Thon',
    images: ['/social-preview.png'],
  },
}

export default function TradingCompetitionLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <>
      {children}
      <Confetti />
    </>
  )
}
