import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers/providers'
import { Toaster } from '@/components/ui/toaster'
import { Analytics } from '@vercel/analytics/next'
import type { ReactNode } from 'react'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div
            className="flex flex-1 justify-center items-center"
            style={{ background: `url('/pattern.png') repeat black` }}
          >
            <div className="flex flex-col min-h-screen z-0 w-full items-center">
              {children}
            </div>
          </div>
        </Providers>
        <Toaster />
        <Analytics />
      </body>
    </html>
  )
}
