import type { Metadata } from 'next'
import './globals.css'
import '@/utils/fonts'
import Providers from '@/components/Providers'

export const metadata: Metadata = {
  title: 'Ooga Booga',
  description: 'Ooga Booga',
  icons: {
    icon: ['/images/favicon.ico?v=4'],
    apple: ['/images/apple-touch-icon.png?v=4'],
    shortcut: ['/images/apple-touch-icon.png']
  }
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
