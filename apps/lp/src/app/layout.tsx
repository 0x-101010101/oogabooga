import type { Metadata } from 'next'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import type { ReactNode } from 'react'
import GoogleAnalytics from '@/components/google-analytics/google-analytics'
import LayoutWrapper from '@/components/layout-wrapper'
import { Providers } from '@/components/providers/providers'
import { CONFIG } from '@/config/env'

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: 'Multichain Liquidity Aggregator',
  metadataBase: new URL('https://www.oogabooga.io/'),
  keywords:
    'Berachain, HyperLiquid, Ooga Booga, oogabooga, Liquidity Aggregator, dex, defi',
  robots: 'index, follow',
  openGraph: {
    description: 'Multichain Liquidity Aggregator',
    title: 'Ooga Booga',
    images: [
      {
        url: '/social-preview.png',
        width: 1200,
        height: 630,
        alt: 'Ooga Booga',
      },
      {
        url: '/social-preview-square.png',
        width: 550,
        height: 550,
        alt: 'Ooga Booga',
      },
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    title: 'Ooga Booga',
    description: 'Multichain Liquidity Aggregator',
    images: ['/social-preview.png'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en">
      <GoogleAnalytics />
      <body>
        <Providers>
          <LayoutWrapper>{children}</LayoutWrapper>
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
