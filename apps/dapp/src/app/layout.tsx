import { Inter } from 'next/font/google'
import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import DelegatePopup from '@/components/delegate-popup/delegate-popup'
import Footer from '@/components/footer/footer'
import GoogleAnalytics from '@/components/google-analytics/google-analytics'
import { Header } from '@/components/header/header'
import NotificationBanner from '@/components/notification-banner/notification-banner'
import { Providers } from '@/components/providers/providers'
import TradeAnalysisPopup from '@/components/trade-analysis-popup/trade-analysis-popup'
import { Toaster } from '@/components/ui/toaster'
import { CONFIG, DEFAULT_CHAIN } from '@/config/env'
import { getCurrentThemeClassName } from '@/lib/theme'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
  metadataBase: new URL(CONFIG.OB_URL),
  keywords: `${DEFAULT_CHAIN.name}, Ooga Booga, oogabooga, Liquidity Aggregator, dex, defi`,
  robots: 'index, follow',
  openGraph: {
    description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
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
    description: `${DEFAULT_CHAIN.name} Native Liquidity Aggregator`,
    images: ['/social-preview.png'],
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

            <DelegatePopup />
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
