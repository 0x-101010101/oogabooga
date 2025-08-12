'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import Footer from '@/components/footer/footer'

interface LayoutWrapperProps {
  children: ReactNode
}

export default function LayoutWrapper({ children }: LayoutWrapperProps) {
  const pathname = usePathname()
  const isHomePage = pathname === '/'

  return (
    <div className={`bg-black p-4 z-0 ${isHomePage ? 'fullheight' : ''}`}>
      <div
        className={`flex flex-col bg-black/50 z-0 ${isHomePage ? 'fullheight' : ''}`}
      >
        {children}
        <Footer />
      </div>
    </div>
  )
}
