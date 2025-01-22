import PatternLayout from '@/components/layouts/pattern-layout'
import { CONFIG } from '@/config/env'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Ooga Bucks',
  description: "Berachain's native liquidity aggregator.",
  metadataBase: new URL(CONFIG.OB_URL),
  keywords: 'Ooga Bucks, airdrop, Berachain, rewards',
  robots: 'index, follow',
  openGraph: {
    description: "Berachain's native liquidity aggregator.",
    title: 'Ooga Bucks',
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
    description: "Berachain's native liquidity aggregator.",
    title: 'Ooga Bucks',
    images: ['/ooga-bucks-social-preview.png'],
  },
}

export default function OogaBucksLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return <PatternLayout>{children}</PatternLayout>
}
