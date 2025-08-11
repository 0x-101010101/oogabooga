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
import ZeroFeesPopup from '@/components/zero-fees-popup/zero-fees-popup'
import { SITE_METADATA } from '@/lib/constants/metadata'
import { getCurrentThemeClassName } from '@/lib/theme'

export const metadata: Metadata = SITE_METADATA

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const themeClassName = getCurrentThemeClassName()

  return (
    <html lang="en" className={themeClassName}>
      <GoogleAnalytics />
      <body>
        <Providers>
          <div className="flex flex-col min-h-screen min-w-[320px] bg-[#151515]">
            <Header />
            {children}
            <Footer />
            <ZeroFeesPopup />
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
