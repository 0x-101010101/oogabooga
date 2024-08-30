import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import GoogleAnalytics from '@/components/google-analytics/google-analytics'
import Bears from '@/components/lp/bears'
import { Providers } from '@/components/providers/providers'
import { CONFIG } from '@/config/env'
import { Analytics } from '@vercel/analytics/next'
import type { ReactNode } from 'react'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: 'Berachain’s Native Liquidity Aggregator',
  metadataBase: new URL(CONFIG.OB_URL),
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
    ],
    url: CONFIG.OB_URL,
  },
  twitter: {
    description: 'Berachain’s Native Liquidity Aggregator',
    title: 'Ooga Booga',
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
            className="flex flex-col bg-slate-100 min-h-screen  z-0"
            style={{
              background: `url('/lp/ob-bg.jpg') center center no-repeat`,
              backgroundSize: 'cover',
            }}
          >
            <div className="flex flex-col min-h-screen z-0 bg-black/50">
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
