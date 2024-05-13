import Providers from '@/components/Providers'
import '@/utils/fonts'
import { Analytics } from '@vercel/analytics/react'
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: 'Ooga Booga',
  icons: {
    icon: ['/images/favicon.ico?v=4'],
    apple: ['/images/apple-touch-icon.png?v=4'],
    shortcut: ['/images/apple-touch-icon.png'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  )
}
