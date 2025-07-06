import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import type { ReactNode } from 'react'
import GoogleAnalytics from '@/components/google-analytics/google-analytics'
import Bears from '@/components/lp/bears'
import { Providers } from '@/components/providers/providers'
import { CONFIG } from '@/config/env'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: 'Berachain’s Native Liquidity Aggregator',
  metadataBase: new URL(CONFIG.OB_URL),
  keywords: 'Berachain, Ooga Booga, oogabooga, Liquidity Aggregator, dex, defi',
  robots: 'index, follow',
  openGraph: {
    description: 'Berachain’s Native Liquidity Aggregator',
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
    description: 'Berachain’s Native Liquidity Aggregator',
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
      <body className={inter.className}>
        <Providers>
          <div
            className="bg-slate-100 fullheight  z-0"
            style={{
              background: `url('/lp/ob-bg.jpg') center center no-repeat`,
              backgroundSize: 'cover',
            }}
          >
            <div className="flex flex-col fullheight z-0 bg-black/50">
              {children}
              <Bears />
            </div>
          </div>
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
