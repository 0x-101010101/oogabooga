import { Inter } from 'next/font/google'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Footer from '@/components/footer/footer'
import GoogleAnalytics from '@/components/google-analytics/google-analytics'
import { Header } from '@/components/header/header'
import NotificationBanner from '@/components/notification-banner/notification-banner'
import { Providers } from '@/components/providers/providers'
import TradeAnalysisPopup from '@/components/trade-analysis-popup/trade-analysis-popup'
import { Toaster } from '@/components/ui/toaster'
import { CONFIG, DEFAULT_CHAIN, DEFAULT_CHAIN_ID } from '@/config/env'
import { getFaviconMetadata } from '@/lib/favicon'
import { getCurrentThemeClassName } from '@/lib/theme'
import { isBeraChain } from '@/lib/utils'

const inter = Inter({ subsets: ['latin'] })

const socialPreviewUrl = `/social-preview${isBeraChain(DEFAULT_CHAIN_ID) ? '' : '-hl'}.png`

export const metadata: Metadata = {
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
        url: socialPreviewUrl,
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
    images: [socialPreviewUrl],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const themeClassName = getCurrentThemeClassName()

  return (
    <html lang="en" className={themeClassName}>
      <GoogleAnalytics />
      <body className={inter.className}>
        <Providers>
          <div className="flex flex-col min-h-screen min-w-[320px] bg-[#151515]">
            <Header />
            {children}
            <Footer />
          </div>
          <Toaster />
          <NotificationBanner />
          <TradeAnalysisPopup />
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
